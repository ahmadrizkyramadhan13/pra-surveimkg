import { Request, Response } from 'express';
import { prisma } from '../prisma';

export async function getDashboardData(_req: Request, res: Response) {
  try {
    const [surveys, stations, mainUnits, supportCatalog] = await Promise.all([
      prisma.survey.findMany({
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        include: {
          station: true,
          createdBy: {
            select: { id: true, nip: true, name: true, email: true, role: true },
          },
          verifiedByAdmin: {
            select: { id: true, nip: true, name: true, email: true, role: true },
          },
          teamMembers: true,
          documents: true,
          mainItems: {
            include: { mainUnit: true },
          },
          supportItems: {
            include: { supportCatalog: true },
          },
        },
      }),
      prisma.station.findMany({
        orderBy: { stationCode: 'asc' },
      }),
      prisma.mainEquipmentUnit.findMany({
        orderBy: { equipmentCode: 'asc' },
      }),
      prisma.supportEquipmentCatalog.findMany({
        orderBy: { name: 'asc' },
      }),
    ]);

    const kpi = {
      draftAndPostponed: surveys.filter(
        (s) => s.status === 'DRAFT' || s.status === 'POSTPONED'
      ).length,
      waitingAdminVerify: surveys.filter((s) => s.status === 'WAITING_ADMIN_VERIFY').length,
      onSurvey: surveys.filter((s) => s.status === 'ON_SURVEY').length,
      returnedAndCompleted: surveys.filter(
        (s) => s.status === 'RETURN_CHECKED' || s.status === 'COMPLETED'
      ).length,
      revisionRequired: surveys.filter(
        (s) => s.status === 'REVISION_REQUIRED' || s.status === 'NEEDS_REVISION'
      ).length,
      total: surveys.length,
    };

    return res.status(200).json({
      kpi,
      surveys,
      stations,
      mainUnits,
      supportCatalog,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memuat data dashboard.',
    });
  }
}
