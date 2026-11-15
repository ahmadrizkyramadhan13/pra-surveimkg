import { Request, Response } from 'express';
import { prisma } from '../prisma';

const ELIGIBLE_SYNC_STATUSES = new Set(['ON_SURVEY', 'RETURN_CHECKED', 'COMPLETED']);

/**
 * Endpoint Antar-Layanan Berpengaman Token (Golden Rule #10):
 * GET /api/public/surveys/:surveyCode/basic
 * Hanya mengembalikan 7 atribut kontrak:
 * surveyCode, locationName, latitude, longitude, stationCode, plannedDeparture, plannedReturn
 */
export async function getBasicSurveyForSync(req: Request, res: Response) {
  try {
    const { surveyCode } = req.params;
    const survey = await prisma.survey.findUnique({
      where: { surveyCode },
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

    return res.status(200).json({
      surveyCode: survey.surveyCode,
      locationName: survey.locationName,
      latitude: survey.latitude,
      longitude: survey.longitude,
      stationCode: survey.stationCode,
      plannedDeparture: survey.plannedDeparture.toISOString(),
      plannedReturn: survey.plannedReturn.toISOString(),
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menyinkronkan data dasar survei.',
    });
  }
}
