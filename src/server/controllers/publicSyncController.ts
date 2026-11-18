import { Request, Response } from 'express';
import { prisma } from '../prisma';

const ELIGIBLE_SYNC_STATUSES = new Set(['ON_SURVEY', 'RETURN_CHECKED', 'COMPLETED']);

function parseMatrasJson(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ['DARAT'];
  } catch {
    return ['DARAT'];
  }
}

function serializePublicSurvey(survey: {
  surveyCode: string;
  title: string;
  division: string;
  matras: string;
  province: string | null;
  city: string | null;
  district: string | null;
  locationDetail: string | null;
  locationName: string;
  stationCode: string | null;
  latitude: number;
  longitude: number;
  plannedDeparture: Date;
  plannedReturn: Date;
  actualDeparture: Date | null;
  returnedAt: Date | null;
  status: string;
  leaderName: string;
  leaderNip: string;
  teamMembers: Array<{
    memberName: string;
    memberNip: string | null;
    institution: string | null;
    roleInTeam: string;
  }>;
}) {
  return {
    surveyCode: survey.surveyCode,
    title: survey.title,
    division: survey.division,
    matras: parseMatrasJson(survey.matras),
    province: survey.province,
    city: survey.city,
    district: survey.district,
    locationDetail: survey.locationDetail,
    locationName: survey.locationName,
    stationCode: survey.stationCode,
    latitude: survey.latitude,
    longitude: survey.longitude,
    plannedDeparture: survey.plannedDeparture.toISOString(),
    plannedReturn: survey.plannedReturn.toISOString(),
    actualDeparture: survey.actualDeparture ? survey.actualDeparture.toISOString() : null,
    returnedAt: survey.returnedAt ? survey.returnedAt.toISOString() : null,
    status: survey.status,
    leaderName: survey.leaderName,
    leaderNip: survey.leaderNip,
    teamMembers: survey.teamMembers.map((m) => ({
      memberName: m.memberName,
      memberNip: m.memberNip,
      institution: m.institution || 'BMKG',
      roleInTeam: m.roleInTeam,
    })),
  };
}

/**
 * Endpoint Antar-Layanan Berpengaman Token:
 * GET /api/public/surveys/:surveyCode/basic
 * Mengembalikan JSON lengkap untuk Auto-Fill otomatis di website Pasca-Survei.
 */
export async function getBasicSurveyForSync(req: Request, res: Response) {
  try {
    const { surveyCode } = req.params;
    const survey = await prisma.survey.findUnique({
      where: { surveyCode },
      include: {
        teamMembers: {
          orderBy: { id: 'asc' },
        },
      },
    });

    if (!survey) {
      return res.status(404).json({
        error: `Tiket survei ${surveyCode} tidak ditemukan.`,
      });
    }

    if (!ELIGIBLE_SYNC_STATUSES.has(survey.status)) {
      return res.status(422).json({
        error: `Tiket survei ${surveyCode} belum mencapai status minimal ON_SURVEY (status saat ini: ${survey.status}).`,
      });
    }

    return res.status(200).json(serializePublicSurvey(survey));
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menyinkronkan data dasar survei.',
    });
  }
}

/**
 * Endpoint Antar-Layanan Berpengaman Token:
 * GET /api/public/surveys
 * Mengembalikan daftar survei beserta metadata lengkap untuk sinkronisasi & Auto-Fill Pasca-Survei.
 */
export async function listPublicSurveysForSync(req: Request, res: Response) {
  try {
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
    const whereClause =
      statusParam === 'ALL'
        ? {}
        : statusParam
        ? { status: statusParam as never }
        : { status: { in: ['ON_SURVEY', 'RETURN_CHECKED', 'COMPLETED'] as never[] } };

    const surveys = await prisma.survey.findMany({
      where: whereClause,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      include: {
        teamMembers: {
          orderBy: { id: 'asc' },
        },
      },
    });

    return res.status(200).json({
      surveys: surveys.map(serializePublicSurvey),
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengambil daftar survei publik.',
    });
  }
}
