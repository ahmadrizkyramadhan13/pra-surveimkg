import { Request, Response } from 'express';
import { DocumentType } from '@prisma/client';
import { prisma } from '../prisma';
import { recordAuditLog } from '../services/auditService';
import { findSurveyByIdOrCode } from './surveyController';

class HttpValidationError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function resolveAdminActor(req: Request, res: Response): Promise<number | null> {
  if (req.session?.user && req.session.user.role !== 'ADMIN') {
    res.status(403).json({
      error: 'Akses ditolak: Hanya peran ADMIN yang berwenang melakukan tindakan verifikasi ini.',
    });
    return null;
  }

  if (req.session?.user?.id) {
    return req.session.user.id;
  }

  const defaultAdmin = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
  });
  return defaultAdmin?.id ?? 1;
}

/**
 * Panel Pemeriksaan Otomatis (Real-time Conflict & Stock Check) untuk Layar 8 Admin
 */
export async function getVerifyDepartureEvaluation(req: Request, res: Response) {
  try {
    const { idOrCode } = req.params;
    const survey = await findSurveyByIdOrCode(idOrCode);

    if (!survey) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    const mainConflicts: Array<{
      equipmentCode: string;
      reason: string;
    }> = [];

    for (const item of survey.mainItems) {
      const unit = item.mainUnit;
      const isCurrentlyOnThisSurvey =
        survey.status === 'ON_SURVEY' && unit.availability === 'DIPINJAM';

      if (unit.condition !== 'BAIK') {
        mainConflicts.push({
          equipmentCode: unit.equipmentCode,
          reason: `Kondisi fisik alat ${unit.condition} (tidak BAIK).`,
        });
      }

      if (!isCurrentlyOnThisSurvey && unit.availability !== 'TERSEDIA') {
        mainConflicts.push({
          equipmentCode: unit.equipmentCode,
          reason: `Status ketersediaan ${unit.availability} (tidak TERSEDIA).`,
        });
      }

      const overlappingSurvey = await prisma.survey.findFirst({
        where: {
          id: { not: survey.id },
          status: 'ON_SURVEY',
          plannedDeparture: { lte: survey.plannedReturn },
          plannedReturn: { gte: survey.plannedDeparture },
          mainItems: {
            some: { mainUnitId: unit.id },
          },
        },
        select: { surveyCode: true, plannedDeparture: true, plannedReturn: true },
      });

      if (overlappingSurvey) {
        mainConflicts.push({
          equipmentCode: unit.equipmentCode,
          reason: `Bentrok tanggal dengan survei aktif ${overlappingSurvey.surveyCode}.`,
        });
      }
    }

    const supportShortages: Array<{
      name: string;
      qtyBrought: number;
      availableQty: number;
    }> = [];

    for (const item of survey.supportItems) {
      const catalog = item.supportCatalog;
      if (survey.status !== 'ON_SURVEY' && catalog.availableQty < item.qtyBrought) {
        supportShortages.push({
          name: catalog.name,
          qtyBrought: item.qtyBrought,
          availableQty: catalog.availableQty,
        });
      }
    }

    const preTestAllPassed =
      (survey.mainItems.length > 0 || survey.supportItems.length > 0) &&
      survey.mainItems.every((m) => m.preTestStatus === 'LOLOS') &&
      survey.supportItems.every((s) => s.preCheckStatus === 'SIAP');

    const approvalDoc = survey.documents.find((d) => d.docType === 'APPROVAL_LETTER');
    const bmnDoc = survey.documents.find((d) => d.docType === 'BMN_EXIT_PERMIT');

    const bothDocsUploaded = Boolean(approvalDoc?.isUploaded && bmnDoc?.isUploaded);
    const bothDocsVerified = Boolean(approvalDoc?.isVerified && bmnDoc?.isVerified);

    const mainItemsOk = mainConflicts.length === 0;
    const supportStockOk = supportShortages.length === 0;

    const canApprove =
      mainItemsOk &&
      supportStockOk &&
      preTestAllPassed &&
      bothDocsUploaded &&
      bothDocsVerified &&
      survey.status === 'WAITING_ADMIN_VERIFY';

    const checks = {
      mainItemsOk,
      mainConflicts,
      supportStockOk,
      supportShortages,
      preTestAllPassed,
      bothDocsUploaded,
      bothDocsVerified,
      canApprove,
    };

    return res.status(200).json({
      survey,
      checks,
      evaluation: checks,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengevaluasi kesiapan verifikasi.',
    });
  }
}

/**
 * Toggle verifikasi dokumen surat (APPROVAL_LETTER | BMN_EXIT_PERMIT | REQUEST_LETTER | PKS_DOCUMENT) + adminNotes oleh ADMIN
 */
export async function verifySurveyDocumentByAdmin(req: Request, res: Response) {
  try {
    const adminId = await resolveAdminActor(req, res);
    if (!adminId) return;

    const { idOrCode, docType } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    const isValidDocType =
      docType === 'APPROVAL_LETTER' ||
      docType === 'BMN_EXIT_PERMIT' ||
      docType === 'REQUEST_LETTER' ||
      docType === 'PKS_DOCUMENT';

    if (!isValidDocType) {
      return res.status(400).json({
        error:
          'Jenis dokumen (docType) wajib APPROVAL_LETTER, BMN_EXIT_PERMIT, REQUEST_LETTER, atau PKS_DOCUMENT.',
      });
    }

    const { isVerified, adminNotes } = req.body as {
      isVerified?: boolean;
      adminNotes?: string | null;
    };

    const targetDoc = existing.documents.find((d) => d.docType === docType);
    if (!targetDoc || !targetDoc.isUploaded) {
      return res.status(404).json({
        error: `Dokumen ${docType} belum diunggah pada survei ${existing.surveyCode}.`,
      });
    }

    const nextVerified = isVerified !== undefined ? Boolean(isVerified) : !targetDoc.isVerified;
    const nextNotes =
      adminNotes !== undefined ? (adminNotes ? adminNotes.trim() : null) : targetDoc.adminNotes;

    const updatedDoc = await prisma.$transaction(async (tx) => {
      const doc = await tx.surveyDocument.update({
        where: {
          surveyId_docType: {
            surveyId: existing.id,
            docType: docType as DocumentType,
          },
        },
        data: {
          isVerified: nextVerified,
          verifiedById: nextVerified ? adminId : null,
          verifiedAt: nextVerified ? new Date() : null,
          adminNotes: nextNotes,
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'ADMIN_VERIFY_DOCUMENT',
          entity: 'SurveyDocument',
          entityId: `${existing.surveyCode}:${docType}`,
          beforeJson: {
            isVerified: targetDoc.isVerified,
            adminNotes: targetDoc.adminNotes,
          },
          afterJson: {
            isVerified: doc.isVerified,
            adminNotes: doc.adminNotes,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return doc;
    });

    const refreshed = await findSurveyByIdOrCode(existing.surveyCode);

    return res.status(200).json({
      message: `Status verifikasi dokumen ${docType} berhasil diperbarui (isVerified: ${updatedDoc.isVerified}).`,
      document: updatedDoc,
      survey: refreshed,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memperbarui verifikasi dokumen.',
    });
  }
}

/**
 * Tombol "Kembalikan untuk Revisi" (WAITING_ADMIN_VERIFY -> REVISION_REQUIRED / NEEDS_REVISION)
 * Wajib mengisi revisionNotes dan mencatat AuditLog.
 */
export async function rejectSurveyForRevision(req: Request, res: Response) {
  try {
    const adminId = await resolveAdminActor(req, res);
    if (!adminId) return;

    const { idOrCode } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    const {
      revisionNotes,
      targetStatus,
      approvalVerified,
      approvalAdminNotes,
      bmnVerified,
      bmnAdminNotes,
    } = req.body as {
      revisionNotes?: string;
      targetStatus?: 'REVISION_REQUIRED' | 'NEEDS_REVISION';
      approvalVerified?: boolean;
      approvalAdminNotes?: string | null;
      bmnVerified?: boolean;
      bmnAdminNotes?: string | null;
    };

    if (!revisionNotes || !revisionNotes.trim()) {
      return res.status(400).json({
        error: 'Catatan alasan revisi (revisionNotes) wajib diisi saat mengembalikan tiket ke Penguji (USER).',
      });
    }

    const nextStatus =
      targetStatus === 'NEEDS_REVISION' ? 'NEEDS_REVISION' : 'REVISION_REQUIRED';

    await prisma.$transaction(async (tx) => {
      if (approvalVerified !== undefined || approvalAdminNotes !== undefined) {
        const doc1 = existing.documents.find((d) => d.docType === 'APPROVAL_LETTER');
        if (doc1) {
          await tx.surveyDocument.update({
            where: { id: doc1.id },
            data: {
              isVerified: approvalVerified !== undefined ? Boolean(approvalVerified) : doc1.isVerified,
              adminNotes:
                approvalAdminNotes !== undefined
                  ? approvalAdminNotes?.trim() || null
                  : doc1.adminNotes,
              verifiedById: approvalVerified ? adminId : null,
              verifiedAt: approvalVerified ? new Date() : null,
            },
          });
        }
      }

      if (bmnVerified !== undefined || bmnAdminNotes !== undefined) {
        const doc2 = existing.documents.find((d) => d.docType === 'BMN_EXIT_PERMIT');
        if (doc2) {
          await tx.surveyDocument.update({
            where: { id: doc2.id },
            data: {
              isVerified: bmnVerified !== undefined ? Boolean(bmnVerified) : doc2.isVerified,
              adminNotes:
                bmnAdminNotes !== undefined ? bmnAdminNotes?.trim() || null : doc2.adminNotes,
              verifiedById: bmnVerified ? adminId : null,
              verifiedAt: bmnVerified ? new Date() : null,
            },
          });
        }
      }

      await tx.survey.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          revisionNotes: revisionNotes.trim(),
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'ADMIN_RETURN_FOR_REVISION',
          entity: 'Survey',
          entityId: existing.surveyCode,
          beforeJson: { status: existing.status, revisionNotes: existing.revisionNotes },
          afterJson: { status: nextStatus, revisionNotes: revisionNotes.trim() },
          ipAddress: req.ip,
        },
        tx
      );
    });

    const refreshed = await findSurveyByIdOrCode(existing.surveyCode);

    return res.status(200).json({
      message: `Tiket survei ${existing.surveyCode} dikembalikan untuk revisi (${nextStatus}).`,
      survey: refreshed,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengembalikan tiket untuk revisi.',
    });
  }
}

/**
 * Tombol "Setujui Keberangkatan Survei (ON_SURVEY)"
 * Menjalankan prisma.$transaction sesuai Aturan Emas #6:
 * (a) Cek ulang kedua surat isVerified == true
 * (b) Cek ulang tidak ada Alat Utama yang availability != TERSEDIA, condition != BAIK,
 *     atau bentrok tanggal (plannedDeparture..plannedReturn) dengan survei ON_SURVEY lain
 * (c) Cek ulang availableQty >= qtyBrought untuk seluruh Alat Pendukung
 * (d) Ubah Alat Utama menjadi DIPINJAM, potong availableQty Alat Pendukung,
 *     ubah status survei ke ON_SURVEY, dan catat AuditLog.
 */
export async function approveSurveyDeparture(req: Request, res: Response) {
  try {
    const adminId = await resolveAdminActor(req, res);
    if (!adminId) return;

    const { idOrCode } = req.params;
    const numericId = Number(idOrCode);
    const whereClause =
      !Number.isNaN(numericId) && /^\d+$/.test(idOrCode)
        ? { id: numericId }
        : { surveyCode: idOrCode };

    await prisma.$transaction(async (tx) => {
      const survey = await tx.survey.findUnique({
        where: whereClause,
        include: {
          documents: true,
          mainItems: {
            include: { mainUnit: true },
          },
          supportItems: {
            include: { supportCatalog: true },
          },
        },
      });

      if (!survey) {
        throw new HttpValidationError(404, `Tiket survei ${idOrCode} tidak ditemukan.`);
      }

      if (survey.status !== 'WAITING_ADMIN_VERIFY') {
        throw new HttpValidationError(
          400,
          `Tiket survei ${survey.surveyCode} tidak dalam status WAITING_ADMIN_VERIFY (status saat ini: ${survey.status}).`
        );
      }

      // (a) Cek ulang kedua surat wajib isUploaded == true dan isVerified == true
      const approvalDoc = survey.documents.find((d) => d.docType === 'APPROVAL_LETTER');
      const bmnDoc = survey.documents.find((d) => d.docType === 'BMN_EXIT_PERMIT');

      if (
        !approvalDoc ||
        !bmnDoc ||
        !approvalDoc.isUploaded ||
        !bmnDoc.isUploaded ||
        !approvalDoc.isVerified ||
        !bmnDoc.isVerified
      ) {
        throw new HttpValidationError(
          400,
          'Persetujuan ditolak: Kedua dokumen surat (APPROVAL_LETTER dan BMN_EXIT_PERMIT) wajib telah diverifikasi (isVerified = true) oleh Admin.'
        );
      }

      // Pastikan semua peralatan sudah LOLOS / SIAP
      if (survey.mainItems.length === 0 && survey.supportItems.length === 0) {
        throw new HttpValidationError(
          400,
          'Persetujuan ditolak: Tidak ada peralatan yang terdaftar pada survei ini.'
        );
      }

      if (
        survey.mainItems.some((m) => m.preTestStatus !== 'LOLOS') ||
        survey.supportItems.some((s) => s.preCheckStatus !== 'SIAP')
      ) {
        throw new HttpValidationError(
          400,
          'Persetujuan ditolak: Seluruh Alat Utama wajib berstatus LOLOS dan Alat Pendukung wajib berstatus SIAP.'
        );
      }

      // (b) Cek ulang setiap Alat Utama: condition == BAIK, availability == TERSEDIA, & bebas bentrok tanggal
      for (const item of survey.mainItems) {
        const freshUnit = await tx.mainEquipmentUnit.findUnique({
          where: { id: item.mainUnitId },
        });

        if (!freshUnit) {
          throw new HttpValidationError(
            404,
            `Alat Utama dengan ID ${item.mainUnitId} tidak ditemukan.`
          );
        }

        if (freshUnit.condition !== 'BAIK') {
          throw new HttpValidationError(
            409,
            `Alat Utama ${freshUnit.equipmentCode} tidak dapat dipinjam karena kondisi fisik ${freshUnit.condition}.`
          );
        }

        if (freshUnit.availability !== 'TERSEDIA') {
          throw new HttpValidationError(
            409,
            `Alat Utama ${freshUnit.equipmentCode} sedang tidak tersedia (status: ${freshUnit.availability}).`
          );
        }

        const dateConflict = await tx.survey.findFirst({
          where: {
            id: { not: survey.id },
            status: 'ON_SURVEY',
            plannedDeparture: { lte: survey.plannedReturn },
            plannedReturn: { gte: survey.plannedDeparture },
            mainItems: {
              some: { mainUnitId: freshUnit.id },
            },
          },
          select: { surveyCode: true },
        });

        if (dateConflict) {
          throw new HttpValidationError(
            409,
            `Alat Utama ${freshUnit.equipmentCode} bentrok jadwal keberangkatan dengan survei ${dateConflict.surveyCode} yang sedang berstatus ON_SURVEY.`
          );
        }
      }

      // (c) Cek ulang setiap Alat Pendukung: availableQty >= qtyBrought
      for (const item of survey.supportItems) {
        const freshCatalog = await tx.supportEquipmentCatalog.findUnique({
          where: { id: item.supportCatalogId },
        });

        if (!freshCatalog) {
          throw new HttpValidationError(
            404,
            `Alat Pendukung dengan ID ${item.supportCatalogId} tidak ditemukan.`
          );
        }

        if (freshCatalog.availableQty < item.qtyBrought) {
          throw new HttpValidationError(
            409,
            `Stok Alat Pendukung ${freshCatalog.name} tidak mencukupi (tersedia: ${freshCatalog.availableQty}, dibutuhkan: ${item.qtyBrought}).`
          );
        }
      }

      // (d) Eksekusi mutasi: ubah Alat Utama menjadi DIPINJAM
      for (const item of survey.mainItems) {
        await tx.mainEquipmentUnit.update({
          where: { id: item.mainUnitId },
          data: {
            availability: 'DIPINJAM',
          },
        });
      }

      // Potong availableQty Alat Pendukung
      for (const item of survey.supportItems) {
        await tx.supportEquipmentCatalog.update({
          where: { id: item.supportCatalogId },
          data: {
            availableQty: {
              decrement: item.qtyBrought,
            },
          },
        });
      }

      // Ubah status survei ke ON_SURVEY
      await tx.survey.update({
        where: { id: survey.id },
        data: {
          status: 'ON_SURVEY',
          verifiedByAdminId: adminId,
          verifiedAt: new Date(),
          actualDeparture: survey.actualDeparture ?? survey.plannedDeparture,
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'ADMIN_APPROVE_DEPARTURE',
          entity: 'Survey',
          entityId: survey.surveyCode,
          beforeJson: { status: survey.status },
          afterJson: {
            status: 'ON_SURVEY',
            borrowedMainUnits: survey.mainItems.map((m) => m.mainUnit.equipmentCode),
            deductedSupportItems: survey.supportItems.map((s) => ({
              name: s.supportCatalog.name,
              qtyBrought: s.qtyBrought,
            })),
          },
          ipAddress: req.ip,
        },
        tx
      );
    });

    const refreshed = await findSurveyByIdOrCode(idOrCode);

    return res.status(200).json({
      message: 'Keberangkatan survei berhasil disetujui (status: ON_SURVEY) dan stok peralatan telah dipotong secara atomik.',
      survey: refreshed,
    });
  } catch (error) {
    if (error instanceof HttpValidationError) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menyetujui keberangkatan survei.',
    });
  }
}
