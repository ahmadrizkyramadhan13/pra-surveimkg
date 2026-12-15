import { Request, Response } from 'express';
import {
  DocumentType,
  PreTestStatus,
  SupportPreCheckStatus,
  SurveyStatus,
} from '@prisma/client';
import { prisma } from '../prisma';
import { recordAuditLog } from '../services/auditService';

export async function generateNextSurveyCode(year = 2026): Promise<string> {
  const prefix = `SRV-${year}-`;
  const existing = await prisma.survey.findMany({
    where: {
      surveyCode: {
        startsWith: prefix,
      },
    },
    select: { surveyCode: true },
  });

  let maxNum = 0;
  for (const item of existing) {
    const parts = item.surveyCode.split('-');
    const num = parseInt(parts[2] || '0', 10);
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  const nextNum = String(maxNum + 1).padStart(3, '0');
  return `${prefix}${nextNum}`;
}

export async function findSurveyByIdOrCode(idOrCode: string) {
  const numericId = Number(idOrCode);
  const where = !Number.isNaN(numericId) && /^\d+$/.test(idOrCode)
    ? { id: numericId }
    : { surveyCode: idOrCode };

  return prisma.survey.findUnique({
    where,
    include: {
      station: true,
      createdBy: {
        select: { id: true, nip: true, name: true, email: true, role: true },
      },
      verifiedByAdmin: {
        select: { id: true, nip: true, name: true, email: true, role: true },
      },
      returnVerifiedBy: {
        select: { id: true, nip: true, name: true, email: true, role: true },
      },
      teamMembers: {
        orderBy: { id: 'asc' },
      },
      documents: {
        orderBy: { docType: 'asc' },
      },
      mainItems: {
        include: { mainUnit: true, testedBy: true },
        orderBy: { id: 'asc' },
      },
      supportItems: {
        include: { supportCatalog: true },
        orderBy: { id: 'asc' },
      },
    },
  });
}

export async function getNextSurveyCode(_req: Request, res: Response) {
  try {
    const surveyCode = await generateNextSurveyCode(2026);
    return res.status(200).json({ surveyCode });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal membuat kode tiket otomatis.',
    });
  }
}

export async function getStations(_req: Request, res: Response) {
  try {
    const stations = await prisma.station.findMany({
      orderBy: { stationCode: 'asc' },
    });
    return res.status(200).json({ stations });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengambil daftar stasiun.',
    });
  }
}

export async function getSurveyDetail(req: Request, res: Response) {
  try {
    const { idOrCode } = req.params;
    const survey = await findSurveyByIdOrCode(idOrCode);

    if (!survey) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    return res.status(200).json({ survey });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memuat detail tiket survei.',
    });
  }
}

import { INDONESIA_PROVINCES } from '../../client/constants/indonesiaProvinces';

function canonicalProvince(raw?: string | null): string | null {
  const v = raw?.trim();
  if (!v) return null;
  const found = INDONESIA_PROVINCES.find((p) => p.toLowerCase() === v.toLowerCase());
  return found ?? '__INVALID__';
}

const VALID_DIVISIONS = ['METEOROLOGI', 'KLIMATOLOGI', 'GEOFISIKA'] as const;
type DivisionValue = (typeof VALID_DIVISIONS)[number];

const VALID_MATRAS_BY_DIVISION: Record<DivisionValue, string[]> = {
  METEOROLOGI: ['DARAT', 'LAUT', 'UDARA'],
  KLIMATOLOGI: ['DARAT', 'LAUT', 'UDARA'],
  GEOFISIKA: ['DARAT', 'UDARA'],
};

const ALL_DOC_TYPES: DocumentType[] = [
  DocumentType.APPROVAL_LETTER,
  DocumentType.BMN_EXIT_PERMIT,
  DocumentType.REQUEST_LETTER,
  DocumentType.PKS_DOCUMENT,
];

function isValidDocumentType(val: unknown): val is DocumentType {
  return (
    val === 'APPROVAL_LETTER' ||
    val === 'BMN_EXIT_PERMIT' ||
    val === 'REQUEST_LETTER' ||
    val === 'PKS_DOCUMENT'
  );
}

function parseAndValidateDivisionMatras(
  rawDivision?: string,
  rawMatras?: string | string[]
): { division: DivisionValue; matras: string[]; error?: string } {
  const divUpper = (rawDivision || 'METEOROLOGI').trim().toUpperCase();
  if (!VALID_DIVISIONS.includes(divUpper as DivisionValue)) {
    return {
      division: 'METEOROLOGI',
      matras: ['DARAT'],
      error: 'Divisi wajib bernilai METEOROLOGI, KLIMATOLOGI, atau GEOFISIKA.',
    };
  }
  const division = divUpper as DivisionValue;
  const allowedMatras = VALID_MATRAS_BY_DIVISION[division];

  let parsedList: string[] = [];
  if (Array.isArray(rawMatras)) {
    parsedList = rawMatras.map((m) => String(m).trim().toUpperCase()).filter(Boolean);
  } else if (typeof rawMatras === 'string' && rawMatras.trim()) {
    try {
      const jsonVal = JSON.parse(rawMatras);
      if (Array.isArray(jsonVal)) {
        parsedList = jsonVal.map((m) => String(m).trim().toUpperCase()).filter(Boolean);
      } else {
        parsedList = rawMatras.split(',').map((m) => m.trim().toUpperCase()).filter(Boolean);
      }
    } catch {
      parsedList = rawMatras.split(',').map((m) => m.trim().toUpperCase()).filter(Boolean);
    }
  } else {
    parsedList = ['DARAT'];
  }

  const invalidForDiv = parsedList.filter((m) => !allowedMatras.includes(m));
  if (invalidForDiv.length > 0) {
    return {
      division,
      matras: allowedMatras,
      error: `Matra ${invalidForDiv.join(', ')} tidak tersedia untuk divisi ${division} (pilihan valid: ${allowedMatras.join(', ')}).`,
    };
  }

  const uniqueMatras = Array.from(new Set(parsedList));
  if (uniqueMatras.length === 0) {
    return {
      division,
      matras: ['DARAT'],
      error: 'Minimal satu matra (DARAT/LAUT/UDARA) wajib dipilih.',
    };
  }

  return { division, matras: uniqueMatras };
}

interface TeamMemberInput {
  memberName: string;
  memberNip?: string | null;
  institution?: string | null;
  roleInTeam?: string;
}

export async function createSurveyStep1(req: Request, res: Response) {
  try {
    const {
      surveyCode: requestedCode,
      title,
      division: rawDivision,
      matras: rawMatras,
      stationCode,
      province,
      city,
      district,
      locationDetail,
      locationName,
      latitude,
      longitude,
      plannedDeparture,
      plannedReturn,
      leaderName,
      leaderNip,
      teamMembers = [],
    } = req.body as {
      surveyCode?: string;
      title?: string;
      division?: string;
      matras?: string | string[];
      stationCode?: string | null;
      province?: string | null;
      city?: string | null;
      district?: string | null;
      locationDetail?: string | null;
      locationName?: string;
      latitude?: number | string;
      longitude?: number | string;
      plannedDeparture?: string;
      plannedReturn?: string;
      leaderName?: string;
      leaderNip?: string;
      teamMembers?: TeamMemberInput[];
    };

    const divCheck = parseAndValidateDivisionMatras(rawDivision, rawMatras);
    if (divCheck.error) {
      return res.status(400).json({ error: divCheck.error });
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    const resolvedLocationDetail = locationDetail?.trim() || null;
    const canonProv = canonicalProvince(province);
    if (canonProv === '__INVALID__') {
      return res.status(400).json({
        error: 'Provinsi tidak valid. Pilih salah satu dari 38 provinsi Indonesia.',
      });
    }
    const resolvedProvince = canonProv;
    const resolvedCity = city?.trim() || null;
    const resolvedDistrict = district?.trim() || null;

    // locationName selalu disusun server dari komponen wilayah (fallback ke input klien)
    const composedFromParts = [resolvedLocationDetail, resolvedDistrict, resolvedCity, resolvedProvince]
      .filter(Boolean)
      .join(', ');
    const computedLocationName = composedFromParts || locationName?.trim() || '';

    if (
      !title?.trim() ||
      !computedLocationName ||
      !resolvedProvince ||
      !resolvedCity ||
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      !leaderName?.trim() ||
      !plannedDeparture ||
      !plannedReturn
    ) {
      return res.status(400).json({
        error:
          'Nama kegiatan, Provinsi, Kota/Kabupaten, koordinat (latitude & longitude), jadwal rencana, serta Nama Ketua Tim wajib diisi.',
      });
    }

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({
        error: 'Koordinat WGS-84 di luar rentang (latitude -90..90, longitude -180..180).',
      });
    }

    const depDate = new Date(plannedDeparture);
    const retDate = new Date(plannedReturn);

    if (Number.isNaN(depDate.getTime()) || Number.isNaN(retDate.getTime()) || retDate <= depDate) {
      return res.status(400).json({
        error: 'Tanggal rencana kembali (plannedReturn) wajib lebih besar dari tanggal rencana berangkat (plannedDeparture).',
      });
    }

    const creatorId = req.authUser?.id;
    if (!creatorId) {
      return res.status(401).json({ error: 'Sesi belum terautentikasi. Silakan login terlebih dahulu.' });
    }

    let stationId: number | null = null;
    let resolvedStationCode: string | null = stationCode ? stationCode.trim() : null;
    if (resolvedStationCode) {
      const st = await prisma.station.findUnique({
        where: { stationCode: resolvedStationCode },
      });
      if (st) {
        stationId = st.id;
      } else {
        resolvedStationCode = null;
      }
    }

    const surveyCode = requestedCode?.trim() || (await generateNextSurveyCode(2026));

    // NIP anggota bersifat opsional/nullable; instansi default "BMKG"; tanpa batas jumlah anggota
    const validMembers = (Array.isArray(teamMembers) ? teamMembers : []).filter(
      (m) => m && m.memberName?.trim()
    );

    const created = await prisma.$transaction(async (tx) => {
      const newSurvey = await tx.survey.create({
        data: {
          surveyCode,
          title: title.trim(),
          division: divCheck.division,
          matras: JSON.stringify(divCheck.matras),
          status: 'DRAFT',
          stationId,
          stationCode: resolvedStationCode,
          province: resolvedProvince,
          city: resolvedCity,
          district: resolvedDistrict,
          locationDetail: resolvedLocationDetail,
          locationName: computedLocationName,
          latitude: lat,
          longitude: lng,
          plannedDeparture: depDate,
          plannedReturn: retDate,
          leaderName: leaderName.trim(),
          leaderNip: leaderNip?.trim() || null,
          createdById: creatorId!,
          teamMembers: {
            create: validMembers.map((m) => ({
              memberName: m.memberName.trim(),
              memberNip: m.memberNip?.trim() || null,
              institution: m.institution?.trim() || 'BMKG',
              roleInTeam: m.roleInTeam?.trim() || 'Anggota Tim',
            })),
          },
          documents: {
            create: ALL_DOC_TYPES.map((docType) => ({
              docType,
              isUploaded: false,
              isVerified: false,
              fileUrl: null,
            })),
          },
        },
        include: {
          station: true,
          teamMembers: true,
          documents: true,
        },
      });

      await recordAuditLog(
        {
          actorId: creatorId!,
          action: 'CREATE_SURVEY_STEP1',
          entity: 'Survey',
          entityId: newSurvey.surveyCode,
          afterJson: {
            surveyCode: newSurvey.surveyCode,
            title: newSurvey.title,
            division: newSurvey.division,
            matras: newSurvey.matras,
            province: newSurvey.province,
            city: newSurvey.city,
            district: newSurvey.district,
            locationName: newSurvey.locationName,
            latitude: newSurvey.latitude,
            longitude: newSurvey.longitude,
            status: newSurvey.status,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return newSurvey;
    });

    return res.status(201).json({
      message: 'Langkah 1 (Divisi, Matra, Lokasi, Jadwal & Tim) berhasil disimpan sebagai DRAFT.',
      survey: created,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menyimpan data Langkah 1.',
    });
  }
}

export async function updateSurveyStep1(req: Request, res: Response) {
  try {
    const { idOrCode } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    const {
      title,
      division: rawDivision,
      matras: rawMatras,
      stationCode,
      province,
      city,
      district,
      locationDetail,
      locationName,
      latitude,
      longitude,
      plannedDeparture,
      plannedReturn,
      leaderName,
      leaderNip,
      teamMembers,
    } = req.body as {
      title?: string;
      division?: string;
      matras?: string | string[];
      stationCode?: string | null;
      province?: string | null;
      city?: string | null;
      district?: string | null;
      locationDetail?: string | null;
      locationName?: string;
      latitude?: number | string;
      longitude?: number | string;
      plannedDeparture?: string;
      plannedReturn?: string;
      leaderName?: string;
      leaderNip?: string;
      teamMembers?: TeamMemberInput[];
    };

    const nextDivisionRaw = rawDivision !== undefined ? rawDivision : existing.division;
    const nextMatrasRaw = rawMatras !== undefined ? rawMatras : existing.matras;
    const divCheck = parseAndValidateDivisionMatras(nextDivisionRaw, nextMatrasRaw);
    if (divCheck.error) {
      return res.status(400).json({ error: divCheck.error });
    }

    const nextTitle = title !== undefined ? title.trim() : existing.title;
    let nextProvince = existing.province;
    if (province !== undefined) {
      const canon = canonicalProvince(province);
      if (canon === '__INVALID__') {
        return res.status(400).json({
          error: 'Provinsi tidak valid. Pilih salah satu dari 38 provinsi Indonesia.',
        });
      }
      nextProvince = canon;
    }
    const nextCity = city !== undefined ? city?.trim() || null : existing.city;
    const nextDistrict = district !== undefined ? district?.trim() || null : existing.district;
    const nextLocationDetail =
      locationDetail !== undefined ? locationDetail?.trim() || null : existing.locationDetail;

    const nextLocation =
      [nextLocationDetail, nextDistrict, nextCity, nextProvince].filter(Boolean).join(', ') ||
      (locationName !== undefined ? locationName.trim() : existing.locationName);
    const nextLat = latitude !== undefined ? Number(latitude) : existing.latitude;
    const nextLng = longitude !== undefined ? Number(longitude) : existing.longitude;
    const nextDep = plannedDeparture ? new Date(plannedDeparture) : existing.plannedDeparture;
    const nextRet = plannedReturn ? new Date(plannedReturn) : existing.plannedReturn;
    const nextLeaderName = leaderName !== undefined ? leaderName.trim() : existing.leaderName;
    const nextLeaderNip =
      leaderNip !== undefined ? leaderNip?.trim() || null : existing.leaderNip;

    if (
      !nextTitle ||
      !nextLocation ||
      Number.isNaN(nextLat) ||
      Number.isNaN(nextLng) ||
      nextLat < -90 ||
      nextLat > 90 ||
      nextLng < -180 ||
      nextLng > 180 ||
      !nextLeaderName
    ) {
      return res.status(400).json({
        error: 'Seluruh field wajib pada Langkah 1 harus terisi dengan benar.',
      });
    }

    if (Number.isNaN(nextDep.getTime()) || Number.isNaN(nextRet.getTime()) || nextRet <= nextDep) {
      return res.status(400).json({
        error: 'Tanggal rencana kembali (plannedReturn) wajib lebih besar dari tanggal rencana berangkat (plannedDeparture).',
      });
    }

    let stationId: number | null = existing.stationId;
    let resolvedStationCode: string | null = existing.stationCode;

    if (stationCode !== undefined) {
      if (!stationCode) {
        stationId = null;
        resolvedStationCode = null;
      } else {
        const st = await prisma.station.findUnique({
          where: { stationCode: stationCode.trim() },
        });
        stationId = st ? st.id : null;
        resolvedStationCode = st ? st.stationCode : null;
      }
    }

    const actorId = req.authUser?.id ?? existing.createdById;

    const updated = await prisma.$transaction(async (tx) => {
      if (Array.isArray(teamMembers)) {
        await tx.surveyTeamMember.deleteMany({
          where: { surveyId: existing.id },
        });

        const validMembers = teamMembers.filter((m) => m && m.memberName?.trim());

        for (const m of validMembers) {
          await tx.surveyTeamMember.create({
            data: {
              surveyId: existing.id,
              memberName: m.memberName.trim(),
              memberNip: m.memberNip?.trim() || null,
              institution: m.institution?.trim() || 'BMKG',
              roleInTeam: m.roleInTeam?.trim() || 'Anggota Tim',
            },
          });
        }
      }

      const survey = await tx.survey.update({
        where: { id: existing.id },
        data: {
          title: nextTitle,
          division: divCheck.division,
          matras: JSON.stringify(divCheck.matras),
          stationId,
          stationCode: resolvedStationCode,
          province: nextProvince,
          city: nextCity,
          district: nextDistrict,
          locationDetail: nextLocationDetail,
          locationName: nextLocation,
          latitude: nextLat,
          longitude: nextLng,
          plannedDeparture: nextDep,
          plannedReturn: nextRet,
          leaderName: nextLeaderName,
          leaderNip: nextLeaderNip,
        },
        include: {
          station: true,
          teamMembers: true,
          documents: true,
        },
      });

      await recordAuditLog(
        {
          actorId,
          action: 'UPDATE_SURVEY_STEP1',
          entity: 'Survey',
          entityId: survey.surveyCode,
          beforeJson: {
            division: existing.division,
            matras: existing.matras,
            locationName: existing.locationName,
            latitude: existing.latitude,
            longitude: existing.longitude,
          },
          afterJson: {
            division: survey.division,
            matras: survey.matras,
            locationName: survey.locationName,
            latitude: survey.latitude,
            longitude: survey.longitude,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return survey;
    });

    return res.status(200).json({
      message: 'Data Langkah 1 berhasil diperbarui.',
      survey: updated,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memperbarui data Langkah 1.',
    });
  }
}

export async function uploadSurveyLetter(req: Request, res: Response) {
  try {
    const { idOrCode } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    const { docType, documentNumber } = req.body as {
      docType?: DocumentType;
      documentNumber?: string;
    };

    if (!isValidDocumentType(docType)) {
      return res.status(400).json({
        error:
          'Jenis dokumen (docType) wajib bernilai APPROVAL_LETTER, BMN_EXIT_PERMIT, REQUEST_LETTER, atau PKS_DOCUMENT.',
      });
    }

    const file = req.file;
    if (!file) {
      return res.status(400).json({
        error: 'File dokumen (PDF/JPG/PNG maks. 10 MB) wajib diunggah.',
      });
    }

    const actorId = req.authUser?.id ?? existing.createdById;
    const fileUrl = `/uploads/documents/${file.filename}`;

    const doc = await prisma.$transaction(async (tx) => {
      const upserted = await tx.surveyDocument.upsert({
        where: {
          surveyId_docType: {
            surveyId: existing.id,
            docType,
          },
        },
        update: {
          documentNumber: documentNumber !== undefined ? documentNumber.trim() || null : undefined,
          fileUrl,
          fileSizeByte: file.size,
          mimeType: file.mimetype,
          isUploaded: true,
          isVerified: false,
          adminNotes: null,
          uploadedAt: new Date(),
        },
        create: {
          surveyId: existing.id,
          docType,
          documentNumber: documentNumber?.trim() || null,
          fileUrl,
          fileSizeByte: file.size,
          mimeType: file.mimetype,
          isUploaded: true,
          isVerified: false,
        },
      });

      await recordAuditLog(
        {
          actorId,
          action: 'UPLOAD_SURVEY_DOCUMENT',
          entity: 'SurveyDocument',
          entityId: `${existing.surveyCode}:${docType}`,
          afterJson: {
            surveyCode: existing.surveyCode,
            docType,
            documentNumber: upserted.documentNumber,
            fileUrl: upserted.fileUrl,
            isUploaded: upserted.isUploaded,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return upserted;
    });

    const refreshedSurvey = await findSurveyByIdOrCode(existing.surveyCode);

    return res.status(200).json({
      message: `Dokumen ${docType} berhasil diunggah dan otomatis terceklis (isUploaded: true).`,
      document: doc,
      survey: refreshedSurvey,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengunggah dokumen surat.',
    });
  }
}

export async function updateDocumentMeta(req: Request, res: Response) {
  try {
    const { idOrCode, docType } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    if (!isValidDocumentType(docType)) {
      return res.status(400).json({
        error: 'Jenis dokumen tidak valid.',
      });
    }

    const { documentNumber } = req.body as { documentNumber?: string };

    const updatedDoc = await prisma.surveyDocument.upsert({
      where: {
        surveyId_docType: {
          surveyId: existing.id,
          docType,
        },
      },
      update: {
        documentNumber: documentNumber?.trim() || null,
      },
      create: {
        surveyId: existing.id,
        docType,
        documentNumber: documentNumber?.trim() || null,
        isUploaded: false,
        isVerified: false,
        fileUrl: null,
      },
    });

    return res.status(200).json({
      message: 'Nomor dokumen berhasil diperbarui.',
      document: updatedDoc,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memperbarui nomor dokumen.',
    });
  }
}

export interface Step3MainItemInput {
  mainUnitId?: number;
  equipmentCode?: string;
  preTestStatus?: PreTestStatus;
  preTestNotes?: string | null;
  testedAt?: string | null;
  testVoltage?: string | null;
}

export interface Step3SupportItemInput {
  supportCatalogId?: number;
  catalogId?: number;
  name?: string;
  qtyBrought: number;
  preCheckStatus?: SupportPreCheckStatus;
  preCheckNotes?: string | null;
}

/**
 * Fase F3 — Layar 5: Simpan Pilihan Katalog Bergambar & Hasil Uji Alat (Step 3)
 * Menerapkan Aturan Emas #4 (Default BELUM_DIUJI, jika >= 1 TERKENDALA -> otomatis POSTPONED).
 */
export async function saveSurveyStep3EquipmentTest(req: Request, res: Response) {
  try {
    const { idOrCode } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    const { mainItems = [], supportItems = [] } = req.body as {
      mainItems?: Step3MainItemInput[];
      supportItems?: Step3SupportItemInput[];
    };

    if (!Array.isArray(mainItems) || !Array.isArray(supportItems)) {
      return res.status(400).json({
        error: 'Format daftar mainItems dan supportItems harus berupa array.',
      });
    }

    const actorId = req.authUser?.id ?? existing.createdById;

    // Resolve Main Equipment Units
    const resolvedMainItems: Array<{
      mainUnitId: number;
      equipmentCode: string;
      preTestStatus: PreTestStatus;
      preTestNotes: string | null;
      testedAt: Date | null;
      testVoltage: string | null;
    }> = [];

    for (const item of mainItems) {
      const unit = item.mainUnitId
        ? await prisma.mainEquipmentUnit.findUnique({ where: { id: Number(item.mainUnitId) } })
        : item.equipmentCode
        ? await prisma.mainEquipmentUnit.findUnique({
            where: { equipmentCode: String(item.equipmentCode).trim() },
          })
        : null;

      if (!unit) {
        return res.status(400).json({
          error: `Alat Utama (${item.equipmentCode || item.mainUnitId}) tidak ditemukan di katalog master.`,
        });
      }

      const status: PreTestStatus =
        item.preTestStatus === 'LOLOS' ||
        item.preTestStatus === 'TERKENDALA' ||
        item.preTestStatus === 'BELUM_DIUJI'
          ? item.preTestStatus
          : 'BELUM_DIUJI';

      let parsedTestedAt: Date | null = null;
      if (status !== 'BELUM_DIUJI') {
        if (item.testedAt) {
          const d = new Date(item.testedAt);
          parsedTestedAt = Number.isNaN(d.getTime()) ? new Date() : d;
        } else {
          parsedTestedAt = new Date();
        }
      }

      resolvedMainItems.push({
        mainUnitId: unit.id,
        equipmentCode: unit.equipmentCode,
        preTestStatus: status,
        preTestNotes:
          item.preTestNotes !== undefined && item.preTestNotes !== null
            ? String(item.preTestNotes).trim() || null
            : null,
        testedAt: parsedTestedAt,
        testVoltage:
          item.testVoltage !== undefined && item.testVoltage !== null
            ? String(item.testVoltage).trim().slice(0, 100) || null
            : null,
      });
    }

    // Resolve Support Equipment Catalog & Validate 1 <= qtyBrought <= availableQty
    const resolvedSupportItems: Array<{
      supportCatalogId: number;
      name: string;
      qtyBrought: number;
      preCheckStatus: SupportPreCheckStatus;
      preCheckNotes: string | null;
    }> = [];

    for (const item of supportItems) {
      const targetCatalogId = item.supportCatalogId ?? item.catalogId;
      const catalog = targetCatalogId
        ? await prisma.supportEquipmentCatalog.findUnique({
            where: { id: Number(targetCatalogId) },
          })
        : item.name
        ? await prisma.supportEquipmentCatalog.findUnique({
            where: { name: String(item.name).trim() },
          })
        : null;

      if (!catalog) {
        return res.status(400).json({
          error: `Alat Pendukung (${item.name || targetCatalogId}) tidak ditemukan di katalog master.`,
        });
      }

      const qty = Number(item.qtyBrought);
      if (!Number.isInteger(qty) || qty < 1 || qty > catalog.availableQty) {
        return res.status(400).json({
          error: `Jumlah dibawa (qtyBrought) untuk ${catalog.name} wajib berada pada rentang 1 <= qtyBrought <= ${catalog.availableQty} (diminta: ${item.qtyBrought}).`,
        });
      }

      const status: SupportPreCheckStatus =
        item.preCheckStatus === 'TERKENDALA' ? 'TERKENDALA' : 'SIAP'; // Alat Pendukung tanpa uji fungsi: default SIAP

      resolvedSupportItems.push({
        supportCatalogId: catalog.id,
        name: catalog.name,
        qtyBrought: qty,
        preCheckStatus: status,
        preCheckNotes:
          item.preCheckNotes !== undefined && item.preCheckNotes !== null
            ? String(item.preCheckNotes).trim() || null
            : null,
      });
    }

    // Aturan Emas #4: Jika >= 1 Alat Utama TERKENDALA atau Alat Pendukung TERKENDALA -> otomatis POSTPONED
    const hasTerkendala =
      resolvedMainItems.some((m) => m.preTestStatus === 'TERKENDALA') ||
      resolvedSupportItems.some((s) => s.preCheckStatus === 'TERKENDALA');

    let nextStatus: SurveyStatus = existing.status;
    if (hasTerkendala) {
      nextStatus = 'POSTPONED';
    } else if (existing.status === 'POSTPONED') {
      nextStatus = 'DRAFT';
    }

    await prisma.$transaction(async (tx) => {
      await tx.surveyMainItem.deleteMany({
        where: { surveyId: existing.id },
      });

      for (const m of resolvedMainItems) {
        await tx.surveyMainItem.create({
          data: {
            surveyId: existing.id,
            mainUnitId: m.mainUnitId,
            preTestStatus: m.preTestStatus,
            preTestNotes: m.preTestNotes,
            testedById: m.preTestStatus !== 'BELUM_DIUJI' ? actorId : null,
            testedAt: m.testedAt,
            testVoltage: m.testVoltage,
          },
        });

        if (m.preTestStatus === 'TERKENDALA' && m.preTestNotes) {
          await tx.mainEquipmentUnit.update({
            where: { id: m.mainUnitId },
            data: { lastNotes: m.preTestNotes },
          });
        }
      }

      await tx.surveySupportItem.deleteMany({
        where: { surveyId: existing.id },
      });

      for (const s of resolvedSupportItems) {
        await tx.surveySupportItem.create({
          data: {
            surveyId: existing.id,
            supportCatalogId: s.supportCatalogId,
            qtyBrought: s.qtyBrought,
            preCheckStatus: s.preCheckStatus,
            preCheckNotes: s.preCheckNotes,
          },
        });
      }

      await tx.survey.update({
        where: { id: existing.id },
        data: { status: nextStatus },
      });

      await recordAuditLog(
        {
          actorId,
          action: hasTerkendala ? 'STEP3_AUTO_POSTPONED' : 'SAVE_STEP3_EQUIPMENT_TEST',
          entity: 'Survey',
          entityId: existing.surveyCode,
          beforeJson: { status: existing.status },
          afterJson: {
            status: nextStatus,
            mainCount: resolvedMainItems.length,
            supportCount: resolvedSupportItems.length,
            hasTerkendala,
          },
          ipAddress: req.ip,
        },
        tx
      );
    });

    const refreshed = await findSurveyByIdOrCode(existing.surveyCode);

    return res.status(200).json({
      message: hasTerkendala
        ? 'Terdapat alat berstatus TERKENDALA. Keberangkatan survei otomatis ditunda (POSTPONED).'
        : 'Data katalog & hasil uji kesiapan alat berhasil disimpan.',
      isPostponed: hasTerkendala,
      hasTerkendala,
      survey: refreshed,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menyimpan hasil uji alat Langkah 3.',
    });
  }
}

/**
 * Fase F3 — Layar 6 & 7: Ajukan Tiket Survei ke Admin (WAITING_ADMIN_VERIFY)
 * Syarat Wajib Server:
 * 1. Minimal ada alat yang dibawa.
 * 2. 0 alat berstatus TERKENDALA (jika ada -> set POSTPONED & tolak).
 * 3. 0 alat berstatus BELUM_DIUJI (100% Alat Utama LOLOS & Alat Pendukung SIAP).
 * 4. 2 dokumen surat (APPROVAL_LETTER & BMN_EXIT_PERMIT) memiliki isUploaded == true.
 */
export async function submitSurveyForVerification(req: Request, res: Response) {
  try {
    const { idOrCode } = req.params;
    const existing = await findSurveyByIdOrCode(idOrCode);

    if (!existing) {
      return res.status(404).json({
        error: `Tiket survei ${idOrCode} tidak ditemukan.`,
      });
    }

    const actorId = req.authUser?.id ?? existing.createdById;

    const mainItems = existing.mainItems || [];
    const supportItems = existing.supportItems || [];

    if (mainItems.length === 0 && supportItems.length === 0) {
      return res.status(400).json({
        error: 'Minimal 1 peralatan wajib dipilih dan diuji pada Langkah 3 sebelum mengajukan ke Admin.',
      });
    }

    const hasMainTerkendala = mainItems.some((m) => m.preTestStatus === 'TERKENDALA');
    const hasSupportTerkendala = supportItems.some((s) => s.preCheckStatus === 'TERKENDALA');

    if (hasMainTerkendala || hasSupportTerkendala) {
      if (existing.status !== 'POSTPONED') {
        await prisma.survey.update({
          where: { id: existing.id },
          data: { status: 'POSTPONED' },
        });
      }
      return res.status(400).json({
        error:
          'Pengajuan ke Admin dikunci karena terdapat alat berstatus TERKENDALA. Keberangkatan wajib ditunda (POSTPONED).',
      });
    }

    const hasMainBelumDiuji = mainItems.some((m) => m.preTestStatus === 'BELUM_DIUJI');
    const hasSupportBelumDiuji = supportItems.some((s) => s.preCheckStatus === 'BELUM_DIUJI');

    if (hasMainBelumDiuji || hasSupportBelumDiuji) {
      return res.status(400).json({
        error:
          'Pengajuan ditolak karena masih terdapat item berstatus BELUM_DIUJI. Seluruh alat wajib selesai diuji (100% LOLOS / SIAP).',
      });
    }

    // Validasi 2 surat wajib (APPROVAL_LETTER & BMN_EXIT_PERMIT) isUploaded == true
    const docs = existing.documents || [];
    const approvalDoc = docs.find((d) => d.docType === 'APPROVAL_LETTER');
    const bmnDoc = docs.find((d) => d.docType === 'BMN_EXIT_PERMIT');

    if (!approvalDoc?.isUploaded || !bmnDoc?.isUploaded) {
      return res.status(400).json({
        error:
          'Kedua dokumen surat wajib (APPROVAL_LETTER & BMN_EXIT_PERMIT) harus sudah diunggah (isUploaded = true) sebelum diajukan ke Admin.',
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.survey.update({
        where: { id: existing.id },
        data: {
          status: 'WAITING_ADMIN_VERIFY',
        },
      });

      await recordAuditLog(
        {
          actorId,
          action: 'SUBMIT_SURVEY_TO_ADMIN',
          entity: 'Survey',
          entityId: existing.surveyCode,
          beforeJson: { status: existing.status },
          afterJson: { status: 'WAITING_ADMIN_VERIFY' },
          ipAddress: req.ip,
        },
        tx
      );
    });

    const refreshed = await findSurveyByIdOrCode(existing.surveyCode);

    return res.status(200).json({
      message: 'Tiket survei berhasil diajukan ke Admin (status: WAITING_ADMIN_VERIFY).',
      survey: refreshed,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengajukan survei ke Admin.',
    });
  }
}
