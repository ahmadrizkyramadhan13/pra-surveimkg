import { Request, Response } from 'express';
import { ReturnCondition } from '@prisma/client';
import { prisma } from '../prisma';
import { recordAuditLog } from '../services/auditService';
import { findSurveyByIdOrCode } from './surveyController';

class HttpReturnError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

interface MainReturnInput {
  id?: number;
  mainUnitId?: number;
  equipmentCode?: string;
  returnCondition?: ReturnCondition;
  returnNotes?: string | null;
}

interface SupportReturnInput {
  id?: number;
  supportCatalogId?: number;
  catalogId?: number;
  name?: string;
  qtyReturnedGood?: number;
  qtyDamagedOrLost?: number;
  returnNotes?: string | null;
}

/**
 * Fase F5 — Layar 10: Simpan & Kirim Ceklis Pengembalian Alat oleh USER (ON_SURVEY -> RETURN_CHECKED)
 * Mematuhi Aturan Emas #7 (returnedAt) & #8 (Rumus Ceklis Kembali Alat Utama & Pendukung).
 */
export async function submitUserReturnChecklist(req: Request, res: Response) {
  try {
    const { idOrCode } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    if (existing.status !== 'ON_SURVEY' && existing.status !== 'RETURN_CHECKED') {
      return res.status(400).json({
        error: `Ceklis pengembalian hanya dapat diisi untuk tiket berstatus ON_SURVEY (status saat ini: ${existing.status}).`,
      });
    }

    const {
      actualDeparture,
      returnedAt,
      scheduleNotes,
      mainItems: rawMainItems,
      mainReturns,
      supportItems: rawSupportItems,
      supportReturns,
    } = req.body as {
      actualDeparture?: string;
      returnedAt?: string;
      scheduleNotes?: string;
      mainItems?: MainReturnInput[];
      mainReturns?: MainReturnInput[];
      supportItems?: SupportReturnInput[];
      supportReturns?: SupportReturnInput[];
    };

    const mainItems = rawMainItems ?? mainReturns ?? [];
    const supportItems = rawSupportItems ?? supportReturns ?? [];

    if (!actualDeparture || !returnedAt || !scheduleNotes || !String(scheduleNotes).trim()) {
      return res.status(400).json({
        error:
          'Tanggal berangkat aktual (actualDeparture), tanggal tiba kembali di kantor (returnedAt), dan catatan jadwal (scheduleNotes) wajib diisi.',
      });
    }

    const depDate = new Date(actualDeparture);
    const retDate = new Date(returnedAt);

    if (Number.isNaN(depDate.getTime()) || Number.isNaN(retDate.getTime())) {
      return res.status(400).json({
        error: 'Format tanggal actualDeparture atau returnedAt tidak valid.',
      });
    }

    if (retDate < depDate) {
      return res.status(400).json({
        error:
          'Tanggal tiba kembali di kantor (returnedAt) wajib lebih besar atau sama dengan tanggal berangkat aktual (actualDeparture).',
      });
    }

    // Validasi Ceklis Kembali Alat Utama per equipmentCode
    const mainUpdates: Array<{
      surveyMainItemId: number;
      equipmentCode: string;
      returnCondition: ReturnCondition;
      returnNotes: string | null;
    }> = [];

    for (const dbItem of existing.mainItems) {
      const inputItem = mainItems.find(
        (m) =>
          (m.id !== undefined && Number(m.id) === dbItem.id) ||
          (m.mainUnitId !== undefined && Number(m.mainUnitId) === dbItem.mainUnitId) ||
          (m.equipmentCode &&
            m.equipmentCode.trim().toUpperCase() === dbItem.mainUnit.equipmentCode.toUpperCase())
      );

      if (!inputItem) {
        return res.status(400).json({
          error: `Data ceklis kembali untuk Alat Utama ${dbItem.mainUnit.equipmentCode} belum diisi.`,
        });
      }

      if (
        inputItem.returnCondition !== 'BAIK' &&
        inputItem.returnCondition !== 'RUSAK' &&
        inputItem.returnCondition !== 'HILANG'
      ) {
        return res.status(400).json({
          error: `Kondisi kembali (returnCondition) untuk Alat Utama ${dbItem.mainUnit.equipmentCode} wajib bernilai BAIK, RUSAK, atau HILANG.`,
        });
      }

      const trimmedNotes = inputItem.returnNotes ? String(inputItem.returnNotes).trim() : '';

      // Aturan Emas #8: Jika RUSAK atau HILANG, returnNotes wajib diisi
      if (
        (inputItem.returnCondition === 'RUSAK' || inputItem.returnCondition === 'HILANG') &&
        !trimmedNotes
      ) {
        return res.status(400).json({
          error: `Catatan kondisi kembali (returnNotes) wajib diisi untuk Alat Utama ${dbItem.mainUnit.equipmentCode} yang berstatus ${inputItem.returnCondition}.`,
        });
      }

      mainUpdates.push({
        surveyMainItemId: dbItem.id,
        equipmentCode: dbItem.mainUnit.equipmentCode,
        returnCondition: inputItem.returnCondition,
        returnNotes: trimmedNotes || null,
      });
    }

    // Validasi Ceklis Kembali Alat Pendukung: qtyReturnedGood + qtyDamagedOrLost === qtyBrought
    const supportUpdates: Array<{
      surveySupportItemId: number;
      name: string;
      qtyBrought: number;
      qtyReturnedGood: number;
      qtyDamagedOrLost: number;
      returnNotes: string | null;
    }> = [];

    for (const dbSupport of existing.supportItems) {
      const inputSupport = supportItems.find(
        (s) =>
          (s.id !== undefined && Number(s.id) === dbSupport.id) ||
          (s.supportCatalogId !== undefined &&
            Number(s.supportCatalogId) === dbSupport.supportCatalogId) ||
          (s.catalogId !== undefined &&
            Number(s.catalogId) === dbSupport.supportCatalogId) ||
          (s.name &&
            s.name.trim().toLowerCase() === dbSupport.supportCatalog.name.toLowerCase())
      );

      if (!inputSupport) {
        return res.status(400).json({
          error: `Data ceklis kembali untuk Alat Pendukung ${dbSupport.supportCatalog.name} belum diisi.`,
        });
      }

      const qtyGood = Number(inputSupport.qtyReturnedGood);
      const qtyLost = Number(inputSupport.qtyDamagedOrLost ?? 0);

      if (
        !Number.isInteger(qtyGood) ||
        !Number.isInteger(qtyLost) ||
        qtyGood < 0 ||
        qtyLost < 0
      ) {
        return res.status(400).json({
          error: `Jumlah kembali baik (qtyReturnedGood) dan rusak/hilang (qtyDamagedOrLost) untuk ${dbSupport.supportCatalog.name} wajib berupa bilangan bulat >= 0.`,
        });
      }

      // Aturan Emas #8: qtyReturnedGood + qtyDamagedOrLost === qtyBrought
      if (qtyGood + qtyLost !== dbSupport.qtyBrought) {
        return res.status(400).json({
          error: `Rumus rekonsiliasi tidak cocok untuk ${dbSupport.supportCatalog.name}: qtyReturnedGood (${qtyGood}) + qtyDamagedOrLost (${qtyLost}) harus sama dengan qtyBrought (${dbSupport.qtyBrought}).`,
        });
      }

      const trimmedNotes = inputSupport.returnNotes
        ? String(inputSupport.returnNotes).trim()
        : '';

      if (qtyLost > 0 && !trimmedNotes) {
        return res.status(400).json({
          error: `Catatan pengembalian (returnNotes) wajib diisi untuk ${dbSupport.supportCatalog.name} karena terdapat ${qtyLost} unit rusak atau hilang (qtyDamagedOrLost > 0).`,
        });
      }

      supportUpdates.push({
        surveySupportItemId: dbSupport.id,
        name: dbSupport.supportCatalog.name,
        qtyBrought: dbSupport.qtyBrought,
        qtyReturnedGood: qtyGood,
        qtyDamagedOrLost: qtyLost,
        returnNotes: trimmedNotes || null,
      });
    }

    const actorId = req.session?.user?.id ?? existing.createdById;

    await prisma.$transaction(async (tx) => {
      for (const m of mainUpdates) {
        await tx.surveyMainItem.update({
          where: { id: m.surveyMainItemId },
          data: {
            isReturned: true,
            returnCondition: m.returnCondition,
            returnNotes: m.returnNotes,
            returnedAt: retDate,
          },
        });
      }

      for (const s of supportUpdates) {
        await tx.surveySupportItem.update({
          where: { id: s.surveySupportItemId },
          data: {
            qtyReturnedGood: s.qtyReturnedGood,
            qtyDamagedOrLost: s.qtyDamagedOrLost,
            returnNotes: s.returnNotes,
            returnedAt: retDate,
          },
        });
      }

      await tx.survey.update({
        where: { id: existing.id },
        data: {
          actualDeparture: depDate,
          returnedAt: retDate,
          scheduleNotes: String(scheduleNotes).trim(),
          status: 'RETURN_CHECKED',
        },
      });

      await recordAuditLog(
        {
          actorId,
          action: 'USER_SUBMIT_RETURN_CHECKLIST',
          entity: 'Survey',
          entityId: existing.surveyCode,
          beforeJson: { status: existing.status },
          afterJson: {
            status: 'RETURN_CHECKED',
            returnedAt: retDate.toISOString(),
            mainUpdates,
            supportUpdates,
          },
          ipAddress: req.ip,
        },
        tx
      );
    });

    const refreshed = await findSurveyByIdOrCode(existing.surveyCode);

    return res.status(200).json({
      message: 'Ceklis pengembalian alat berhasil disimpan dan dikirim ke Admin (status: RETURN_CHECKED).',
      survey: refreshed,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menyimpan ceklis pengembalian alat.',
    });
  }
}

/**
 * Fase F5 — Layar 11 (Panel Atas): Konfirmasi Pengembalian & Tutup Siklus Survei oleh ADMIN (RETURN_CHECKED -> COMPLETED)
 * Menjalankan prisma.$transaction sesuai Aturan Emas #9:
 * - Alat Utama returnCondition == BAIK -> condition = BAIK, availability = TERSEDIA
 * - Alat Utama returnCondition == RUSAK -> condition = RUSAK, availability = DALAM_PERBAIKAN
 * - Alat Pendukung -> availableQty ditambah qtyReturnedGood, dan jika qtyDamagedOrLost > 0 maka totalStock dikurangi qtyDamagedOrLost
 */
export async function confirmReturnByAdmin(req: Request, res: Response) {
  try {
    if (req.session?.user && req.session.user.role !== 'ADMIN') {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya ADMIN yang dapat mengonfirmasi pengembalian peralatan.',
      });
    }

    let adminId = req.session?.user?.id;
    if (!adminId) {
      const defaultAdmin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
      adminId = defaultAdmin?.id ?? 1;
    }

    const { idOrCode } = req.params;
    const numericId = Number(idOrCode);
    const whereClause =
      !Number.isNaN(numericId) && /^\d+$/.test(idOrCode)
        ? { id: numericId }
        : { surveyCode: idOrCode };

    const { returnAdminNotes } = req.body as { returnAdminNotes?: string };

    await prisma.$transaction(async (tx) => {
      const survey = await tx.survey.findUnique({
        where: whereClause,
        include: {
          mainItems: {
            include: { mainUnit: true },
          },
          supportItems: {
            include: { supportCatalog: true },
          },
        },
      });

      if (!survey) {
        throw new HttpReturnError(404, `Tiket survei ${idOrCode} tidak ditemukan.`);
      }

      if (survey.status !== 'RETURN_CHECKED') {
        throw new HttpReturnError(
          400,
          `Konfirmasi pengembalian hanya dapat dijalankan pada tiket berstatus RETURN_CHECKED (status saat ini: ${survey.status}).`
        );
      }

      // 1. Rekonsiliasi Alat Utama di tabel master MainEquipmentUnit
      for (const item of survey.mainItems) {
        const condition = item.returnCondition ?? 'BAIK';
        if (condition === 'BAIK') {
          await tx.mainEquipmentUnit.update({
            where: { id: item.mainUnitId },
            data: {
              condition: 'BAIK',
              availability: 'TERSEDIA',
              lastNotes: item.returnNotes ?? item.mainUnit.lastNotes,
            },
          });
        } else if (condition === 'HILANG') {
          await tx.mainEquipmentUnit.update({
            where: { id: item.mainUnitId },
            data: {
              condition: 'HILANG',
              availability: 'HILANG',
              lastNotes: item.returnNotes ?? 'Hilang saat bertugas di survei lapangan.',
            },
          });
        } else {
          // condition === 'RUSAK'
          await tx.mainEquipmentUnit.update({
            where: { id: item.mainUnitId },
            data: {
              condition: 'RUSAK',
              availability: 'DALAM_PERBAIKAN',
              lastNotes: item.returnNotes ?? 'Rusak saat dikembalikan dari survei lapangan.',
            },
          });
        }
      }

      // 2. Rekonsiliasi Alat Pendukung di tabel master SupportEquipmentCatalog
      for (const item of survey.supportItems) {
        const qtyGood = item.qtyReturnedGood ?? item.qtyBrought;
        const qtyLost = item.qtyDamagedOrLost ?? 0;

        await tx.supportEquipmentCatalog.update({
          where: { id: item.supportCatalogId },
          data: {
            availableQty: {
              increment: qtyGood,
            },
            ...(qtyLost > 0
              ? {
                  totalStock: {
                    decrement: qtyLost,
                  },
                }
              : {}),
          },
        });
      }

      // 3. Ubah status survei menjadi COMPLETED
      await tx.survey.update({
        where: { id: survey.id },
        data: {
          status: 'COMPLETED',
          returnVerifiedById: adminId!,
          returnCompletedAt: new Date(),
        },
      });

      await recordAuditLog(
        {
          actorId: adminId!,
          action: 'ADMIN_CONFIRM_RETURN_COMPLETED',
          entity: 'Survey',
          entityId: survey.surveyCode,
          beforeJson: { status: survey.status },
          afterJson: {
            status: 'COMPLETED',
            returnAdminNotes: returnAdminNotes?.trim() || null,
            mainItemsReconciled: survey.mainItems.map((m) => ({
              equipmentCode: m.mainUnit.equipmentCode,
              returnCondition: m.returnCondition,
            })),
            supportItemsReconciled: survey.supportItems.map((s) => ({
              name: s.supportCatalog.name,
              qtyReturnedGood: s.qtyReturnedGood,
              qtyDamagedOrLost: s.qtyDamagedOrLost,
            })),
          },
          ipAddress: req.ip,
        },
        tx
      );
    });

    const refreshed = await findSurveyByIdOrCode(idOrCode);

    return res.status(200).json({
      message: 'Pengembalian peralatan berhasil dikonfirmasi dan siklus survei resmi ditutup (status: COMPLETED).',
      survey: refreshed,
    });
  } catch (error) {
    if (error instanceof HttpReturnError) {
      return res.status(error.statusCode).json({
        error: error.message,
      });
    }
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengonfirmasi pengembalian alat.',
    });
  }
}

/**
 * Kembalikan tiket dari RETURN_CHECKED ke ON_SURVEY jika Admin meminta koreksi ceklis kembali
 */
export async function returnChecklistToOnSurvey(req: Request, res: Response) {
  try {
    if (req.session?.user && req.session.user.role !== 'ADMIN') {
      return res.status(403).json({
        error: 'Akses ditolak: Hanya ADMIN yang dapat mengembalikan ceklis untuk koreksi.',
      });
    }

    let adminId = req.session?.user?.id;
    if (!adminId) {
      const defaultAdmin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
      adminId = defaultAdmin?.id ?? 1;
    }

    const { idOrCode } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.survey.update({
        where: { id: existing.id },
        data: { status: 'ON_SURVEY' },
      });

      await recordAuditLog(
        {
          actorId: adminId!,
          action: 'ADMIN_RETURN_CHECKLIST_FOR_CORRECTION',
          entity: 'Survey',
          entityId: existing.surveyCode,
          beforeJson: { status: existing.status },
          afterJson: { status: 'ON_SURVEY' },
          ipAddress: req.ip,
        },
        tx
      );
    });

    const refreshed = await findSurveyByIdOrCode(existing.surveyCode);

    return res.status(200).json({
      message: 'Tiket dikembalikan ke status ON_SURVEY untuk koreksi ceklis pengembalian.',
      survey: refreshed,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengembalikan ceklis ke ON_SURVEY.',
    });
  }
}
