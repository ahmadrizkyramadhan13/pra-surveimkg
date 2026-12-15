import { Request, Response } from 'express';
import { UnitAvailability, UnitCondition } from '@prisma/client';
import { prisma } from '../prisma';
import { recordAuditLog } from '../services/auditService';

async function resolveCatalogAdminId(req: Request, res: Response): Promise<number | null> {
  if (req.authUser && req.authUser.role !== 'ADMIN') {
    res.status(403).json({
      error: 'Akses ditolak: Hanya peran ADMIN yang dapat mengelola katalog master peralatan.',
    });
    return null;
  }

  if (req.authUser?.id) {
    return req.authUser.id;
  }

  return null;
}

/**
 * Ambil seluruh katalog Alat Utama & Alat Pendukung (untuk Layar 5 Step 3 & Layar 11 Admin)
 */
export async function getEquipmentCatalog(req: Request, res: Response) {
  try {
    const rawDivision = typeof req.query.division === 'string' ? req.query.division.trim().toUpperCase() : '';
    const rawMatras = typeof req.query.matras === 'string' ? req.query.matras.trim() : '';

    const whereMain: { division?: string; matra?: { in: string[] } } = {};
    if (['METEOROLOGI', 'KLIMATOLOGI', 'GEOFISIKA'].includes(rawDivision)) {
      whereMain.division = rawDivision;
    }
    if (rawMatras) {
      const parsedMatras = rawMatras
        .split(',')
        .map((m) => m.trim().toUpperCase())
        .filter((m) => m === 'DARAT' || m === 'LAUT' || m === 'UDARA')
        .filter((m) => !(rawDivision === 'GEOFISIKA' && m === 'LAUT'));
      if (parsedMatras.length > 0) {
        whereMain.matra = { in: Array.from(new Set(parsedMatras)) };
      }
    }

    const [mainUnits, supportCatalog] = await Promise.all([
      prisma.mainEquipmentUnit.findMany({
        where: whereMain,
        orderBy: { equipmentCode: 'asc' },
      }),
      prisma.supportEquipmentCatalog.findMany({
        orderBy: { name: 'asc' },
      }),
    ]);

    return res.status(200).json({
      mainUnits,
      supportCatalog,
      supportCatalogs: supportCatalog,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memuat katalog master peralatan.',
    });
  }
}

/**
 * Tambah Unit Baru ke Katalog Alat Utama (1 unit = 1 kode unik, bmnNumber opsional/nullable, photoUrl wajib)
 */
export async function createMainEquipmentUnit(req: Request, res: Response) {
  try {
    const adminId = await resolveCatalogAdminId(req, res);
    if (!adminId) return;

    const {
      equipmentCode,
      bmnNumber,
      name,
      category,
      division,
      matra,
      photoUrl,
      condition,
      availability,
      lastNotes,
    } = req.body as {
      equipmentCode?: string;
      bmnNumber?: string | null;
      name?: string;
      category?: string;
      division?: string;
      matra?: string;
      photoUrl?: string;
      condition?: UnitCondition;
      availability?: UnitAvailability;
      lastNotes?: string | null;
    };

    if (!equipmentCode?.trim() || !name?.trim() || !category?.trim()) {
      return res.status(400).json({
        error: 'Kode unik alat (equipmentCode), nama alat (name), dan kategori (category) wajib diisi.',
      });
    }

    const resolvedDivision = (division || 'METEOROLOGI').trim().toUpperCase();
    const resolvedMatra = (matra || 'DARAT').trim().toUpperCase();
    if (!['METEOROLOGI', 'KLIMATOLOGI', 'GEOFISIKA'].includes(resolvedDivision)) {
      return res.status(400).json({ error: 'Divisi harus METEOROLOGI, KLIMATOLOGI, atau GEOFISIKA.' });
    }
    if (!['DARAT', 'LAUT', 'UDARA'].includes(resolvedMatra)) {
      return res.status(400).json({ error: 'Matra harus DARAT, LAUT, atau UDARA.' });
    }
    if (resolvedDivision === 'GEOFISIKA' && resolvedMatra === 'LAUT') {
      return res.status(400).json({ error: 'Divisi GEOFISIKA hanya memiliki matra DARAT dan UDARA.' });
    }

    const code = equipmentCode.trim().toUpperCase();
    const existing = await prisma.mainEquipmentUnit.findUnique({
      where: { equipmentCode: code },
    });

    if (existing) {
      return res.status(409).json({
        error: `Alat Utama dengan kode unik ${code} sudah terdaftar di katalog master.`,
      });
    }

    const resolvedPhotoUrl = req.file
      ? `/images/catalog/${req.file.filename}`
      : photoUrl?.trim() || '/images/catalog/vaisala-hmp155.svg';

    const resolvedCondition: UnitCondition =
      condition === 'RUSAK' || condition === 'HILANG' ? condition : 'BAIK';
    const resolvedAvailability: UnitAvailability =
      availability === 'DIPINJAM' ||
      availability === 'DALAM_PERBAIKAN' ||
      availability === 'HILANG'
        ? availability
        : resolvedCondition === 'HILANG'
        ? 'HILANG'
        : resolvedCondition === 'RUSAK'
        ? 'DALAM_PERBAIKAN'
        : 'TERSEDIA';

    const created = await prisma.$transaction(async (tx) => {
      const unit = await tx.mainEquipmentUnit.create({
        data: {
          equipmentCode: code,
          bmnNumber: bmnNumber && String(bmnNumber).trim() ? String(bmnNumber).trim() : null,
          name: name.trim(),
          category: category.trim(),
          division: resolvedDivision,
          matra: resolvedMatra,
          photoUrl: resolvedPhotoUrl,
          condition: resolvedCondition,
          availability: resolvedAvailability,
          lastNotes: lastNotes && String(lastNotes).trim() ? String(lastNotes).trim() : null,
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'CREATE_MAIN_EQUIPMENT_UNIT',
          entity: 'MainEquipmentUnit',
          entityId: unit.equipmentCode,
          afterJson: {
            equipmentCode: unit.equipmentCode,
            bmnNumber: unit.bmnNumber,
            name: unit.name,
            category: unit.category,
            photoUrl: unit.photoUrl,
            condition: unit.condition,
            availability: unit.availability,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return unit;
    });

    return res.status(201).json({
      message: `Unit Alat Utama ${created.equipmentCode} berhasil ditambahkan ke katalog master.`,
      mainUnit: created,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menambahkan unit Alat Utama.',
    });
  }
}

/**
 * Perbarui Unit Alat Utama di Katalog Master
 */
export async function updateMainEquipmentUnit(req: Request, res: Response) {
  try {
    const adminId = await resolveCatalogAdminId(req, res);
    if (!adminId) return;

    const { idOrCode } = req.params;
    const numericId = Number(idOrCode);
    const existing =
      !Number.isNaN(numericId) && /^\d+$/.test(idOrCode)
        ? await prisma.mainEquipmentUnit.findUnique({ where: { id: numericId } })
        : await prisma.mainEquipmentUnit.findUnique({ where: { equipmentCode: idOrCode } });

    if (!existing) {
      return res.status(404).json({
        error: `Unit Alat Utama ${idOrCode} tidak ditemukan.`,
      });
    }

    const {
      bmnNumber,
      name,
      category,
      division,
      matra,
      photoUrl,
      condition,
      availability,
      lastNotes,
    } = req.body as {
      bmnNumber?: string | null;
      name?: string;
      category?: string;
      division?: string;
      matra?: string;
      photoUrl?: string;
      condition?: UnitCondition;
      availability?: UnitAvailability;
      lastNotes?: string | null;
    };

    const nextDivision = division ? division.trim().toUpperCase() : existing.division;
    const nextMatra = matra ? matra.trim().toUpperCase() : existing.matra;
    if (nextDivision === 'GEOFISIKA' && nextMatra === 'LAUT') {
      return res.status(400).json({ error: 'Divisi GEOFISIKA hanya memiliki matra DARAT dan UDARA.' });
    }

    const nextPhotoUrl = req.file
      ? `/images/catalog/${req.file.filename}`
      : photoUrl?.trim() || existing.photoUrl;

    const nextCondition: UnitCondition =
      condition === 'BAIK' || condition === 'RUSAK' || condition === 'HILANG'
        ? condition
        : existing.condition;
    const nextAvailability: UnitAvailability =
      availability === 'TERSEDIA' ||
      availability === 'DIPINJAM' ||
      availability === 'DALAM_PERBAIKAN' ||
      availability === 'HILANG'
        ? availability
        : existing.availability;

    const updated = await prisma.$transaction(async (tx) => {
      const unit = await tx.mainEquipmentUnit.update({
        where: { id: existing.id },
        data: {
          name: name !== undefined ? name.trim() : existing.name,
          category: category !== undefined ? category.trim() : existing.category,
          division: nextDivision,
          matra: nextMatra,
          bmnNumber:
            bmnNumber !== undefined
              ? bmnNumber && String(bmnNumber).trim()
                ? String(bmnNumber).trim()
                : null
              : existing.bmnNumber,
          photoUrl: nextPhotoUrl,
          condition: nextCondition,
          availability: nextAvailability,
          lastNotes:
            lastNotes !== undefined
              ? lastNotes && String(lastNotes).trim()
                ? String(lastNotes).trim()
                : null
              : existing.lastNotes,
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'UPDATE_MAIN_EQUIPMENT_UNIT',
          entity: 'MainEquipmentUnit',
          entityId: unit.equipmentCode,
          beforeJson: {
            condition: existing.condition,
            availability: existing.availability,
            bmnNumber: existing.bmnNumber,
          },
          afterJson: {
            condition: unit.condition,
            availability: unit.availability,
            bmnNumber: unit.bmnNumber,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return unit;
    });

    return res.status(200).json({
      message: `Data unit Alat Utama ${updated.equipmentCode} berhasil diperbarui.`,
      mainUnit: updated,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memperbarui unit Alat Utama.',
    });
  }
}

/**
 * Tombol Pulihkan Unit RUSAK / DALAM_PERBAIKAN kembali ke BAIK & TERSEDIA oleh ADMIN
 */
export async function recoverMainEquipmentUnit(req: Request, res: Response) {
  try {
    const adminId = await resolveCatalogAdminId(req, res);
    if (!adminId) return;

    const { idOrCode } = req.params;
    const numericId = Number(idOrCode);
    const existing =
      !Number.isNaN(numericId) && /^\d+$/.test(idOrCode)
        ? await prisma.mainEquipmentUnit.findUnique({ where: { id: numericId } })
        : await prisma.mainEquipmentUnit.findUnique({ where: { equipmentCode: idOrCode } });

    if (!existing) {
      return res.status(404).json({
        error: `Unit Alat Utama ${idOrCode} tidak ditemukan.`,
      });
    }

    const { lastNotes } = req.body as { lastNotes?: string };

    const recovered = await prisma.$transaction(async (tx) => {
      const unit = await tx.mainEquipmentUnit.update({
        where: { id: existing.id },
        data: {
          condition: 'BAIK',
          availability: 'TERSEDIA',
          lastNotes:
            lastNotes?.trim() ||
            'Telah selesai diservis/dikalibrasi di laboratorium dan dipulihkan ke status BAIK & TERSEDIA.',
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'RECOVER_MAIN_EQUIPMENT_UNIT',
          entity: 'MainEquipmentUnit',
          entityId: unit.equipmentCode,
          beforeJson: {
            condition: existing.condition,
            availability: existing.availability,
          },
          afterJson: {
            condition: unit.condition,
            availability: unit.availability,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return unit;
    });

    return res.status(200).json({
      message: `Unit ${recovered.equipmentCode} berhasil dipulihkan ke kondisi BAIK dan status TERSEDIA.`,
      mainUnit: recovered,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memulihkan status Alat Utama.',
    });
  }
}

/**
 * Tambah Katalog Alat Pendukung Baru (Tanpa kode unik, per jumlah unit, wajib photoUrl)
 */
export async function createSupportEquipmentCatalog(req: Request, res: Response) {
  try {
    const adminId = await resolveCatalogAdminId(req, res);
    if (!adminId) return;

    const { name, unit, unitName, totalStock, availableQty, photoUrl } = req.body as {
      name?: string;
      unit?: string;
      unitName?: string;
      totalStock?: number | string;
      availableQty?: number | string;
      photoUrl?: string;
    };

    if (!name?.trim()) {
      return res.status(400).json({
        error: 'Nama perkakas pendukung (name) wajib diisi.',
      });
    }

    const total = Number(totalStock ?? 10);
    const available =
      availableQty !== undefined ? Number(availableQty) : total;

    if (
      !Number.isInteger(total) ||
      !Number.isInteger(available) ||
      total < 0 ||
      available < 0 ||
      available > total
    ) {
      return res.status(400).json({
        error: 'totalStock dan availableQty wajib berupa bilangan bulat >= 0 dengan availableQty <= totalStock.',
      });
    }

    const existing = await prisma.supportEquipmentCatalog.findUnique({
      where: { name: name.trim() },
    });

    if (existing) {
      return res.status(409).json({
        error: `Alat Pendukung "${name.trim()}" sudah terdaftar di katalog.`,
      });
    }

    const resolvedPhotoUrl = req.file
      ? `/images/catalog/${req.file.filename}`
      : photoUrl?.trim() || '/images/catalog/obeng-set.svg';

    const created = await prisma.$transaction(async (tx) => {
      const catalog = await tx.supportEquipmentCatalog.create({
        data: {
          name: name.trim(),
          unit: (unitName || unit)?.trim() || 'Set',
          totalStock: total,
          availableQty: available,
          photoUrl: resolvedPhotoUrl,
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'CREATE_SUPPORT_EQUIPMENT_CATALOG',
          entity: 'SupportEquipmentCatalog',
          entityId: catalog.id,
          afterJson: {
            name: catalog.name,
            unit: catalog.unit,
            totalStock: catalog.totalStock,
            availableQty: catalog.availableQty,
            photoUrl: catalog.photoUrl,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return catalog;
    });

    return res.status(201).json({
      message: `Katalog Alat Pendukung "${created.name}" berhasil ditambahkan.`,
      supportItem: created,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal menambahkan katalog Alat Pendukung.',
    });
  }
}

/**
 * Perbarui Kuota / Stok Katalog Alat Pendukung
 */
export async function updateSupportEquipmentCatalog(req: Request, res: Response) {
  try {
    const adminId = await resolveCatalogAdminId(req, res);
    if (!adminId) return;

    const { id } = req.params;
    const existing = await prisma.supportEquipmentCatalog.findUnique({
      where: { id: Number(id) },
    });

    if (!existing) {
      return res.status(404).json({
        error: `Katalog Alat Pendukung dengan ID ${id} tidak ditemukan.`,
      });
    }

    const { name, unit, totalStock, availableQty, photoUrl } = req.body as {
      name?: string;
      unit?: string;
      totalStock?: number | string;
      availableQty?: number | string;
      photoUrl?: string;
    };

    const nextTotal = totalStock !== undefined ? Number(totalStock) : existing.totalStock;
    const nextAvailable = availableQty !== undefined ? Number(availableQty) : existing.availableQty;

    if (
      !Number.isInteger(nextTotal) ||
      !Number.isInteger(nextAvailable) ||
      nextTotal < 0 ||
      nextAvailable < 0 ||
      nextAvailable > nextTotal
    ) {
      return res.status(400).json({
        error: 'totalStock dan availableQty wajib berupa bilangan bulat >= 0 dengan availableQty <= totalStock.',
      });
    }

    const nextPhotoUrl = req.file
      ? `/images/catalog/${req.file.filename}`
      : photoUrl?.trim() || existing.photoUrl;

    const updated = await prisma.$transaction(async (tx) => {
      const catalog = await tx.supportEquipmentCatalog.update({
        where: { id: existing.id },
        data: {
          name: name !== undefined ? name.trim() : existing.name,
          unit: unit !== undefined ? unit.trim() : existing.unit,
          totalStock: nextTotal,
          availableQty: nextAvailable,
          photoUrl: nextPhotoUrl,
        },
      });

      await recordAuditLog(
        {
          actorId: adminId,
          action: 'UPDATE_SUPPORT_EQUIPMENT_CATALOG',
          entity: 'SupportEquipmentCatalog',
          entityId: catalog.id,
          beforeJson: {
            totalStock: existing.totalStock,
            availableQty: existing.availableQty,
          },
          afterJson: {
            totalStock: catalog.totalStock,
            availableQty: catalog.availableQty,
          },
          ipAddress: req.ip,
        },
        tx
      );

      return catalog;
    });

    return res.status(200).json({
      message: `Katalog Alat Pendukung "${updated.name}" berhasil diperbarui.`,
      supportItem: updated,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memperbarui katalog Alat Pendukung.',
    });
  }
}
