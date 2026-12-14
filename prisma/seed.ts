import bcrypt from 'bcryptjs';
import {
  PrismaClient,
  Role,
  SurveyStatus,
  DocumentType,
  PreTestStatus,
  SupportPreCheckStatus,
  UnitCondition,
  UnitAvailability,
} from '@prisma/client';

const prisma = new PrismaClient();

const ALL_DOC_TYPES: DocumentType[] = [
  DocumentType.APPROVAL_LETTER,
  DocumentType.BMN_EXIT_PERMIT,
  DocumentType.REQUEST_LETTER,
  DocumentType.PKS_DOCUMENT,
];

async function ensureFourDocumentSlots(
  surveyId: number,
  overrides: Partial<
    Record<
      DocumentType,
      {
        documentNumber?: string | null;
        fileUrl?: string | null;
        fileSizeByte?: number | null;
        mimeType?: string | null;
        isUploaded: boolean;
        isVerified: boolean;
        verifiedById?: number | null;
        verifiedAt?: Date | null;
        adminNotes?: string | null;
      }
    >
  > = {}
) {
  for (const docType of ALL_DOC_TYPES) {
    const data = overrides[docType];
    await prisma.surveyDocument.upsert({
      where: { surveyId_docType: { surveyId, docType } },
      update: data
        ? {
            documentNumber: data.documentNumber ?? null,
            fileUrl: data.fileUrl ?? null,
            fileSizeByte: data.fileSizeByte ?? null,
            mimeType: data.mimeType ?? null,
            isUploaded: data.isUploaded,
            isVerified: data.isVerified,
            verifiedById: data.verifiedById ?? null,
            verifiedAt: data.verifiedAt ?? null,
            adminNotes: data.adminNotes ?? null,
          }
        : {},
      create: {
        surveyId,
        docType,
        documentNumber: data?.documentNumber ?? null,
        fileUrl: data?.fileUrl ?? null,
        fileSizeByte: data?.fileSizeByte ?? null,
        mimeType: data?.mimeType ?? null,
        isUploaded: data?.isUploaded ?? false,
        isVerified: data?.isVerified ?? false,
        verifiedById: data?.verifiedById ?? null,
        verifiedAt: data?.verifiedAt ?? null,
        adminNotes: data?.adminNotes ?? null,
      },
    });
  }
}

async function main() {
  console.log('🌱 Memulai proses seeding database mandiri db_survei (Revisi Konsultasi Pak Najib)...');

  // Password pengembangan (hash bcrypt asli). Ganti lewat env SEED_USER_PASSWORD / SEED_ADMIN_PASSWORD.
  const userPassword = process.env.SEED_USER_PASSWORD || 'User@Bmkg2026';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@Bmkg2026';
  const userHash = await bcrypt.hash(userPassword, 10);
  const adminHash = await bcrypt.hash(adminPassword, 10);

  const userBudi = await prisma.user.upsert({
    where: { nip: '199104102015031004' },
    update: { passwordHash: userHash },
    create: {
      nip: '199104102015031004',
      name: 'Budi Santoso, S.Tr.',
      email: 'budi.santoso@bmkg.go.id',
      passwordHash: userHash,
      role: Role.USER,
    },
  });

  const userKevin = await prisma.user.upsert({
    where: { nip: '199408142019021002' },
    update: { passwordHash: userHash },
    create: {
      nip: '199408142019021002',
      name: 'Johanes Kevin, S.Tr.Inst',
      email: 'johanes.kevin@bmkg.go.id',
      passwordHash: userHash,
      role: Role.USER,
    },
  });

  const adminAhmad = await prisma.user.upsert({
    where: { nip: '199905222026031001' },
    update: { passwordHash: adminHash },
    create: {
      nip: '199905222026031001',
      name: 'Ahmad Rizky Ramadhan',
      email: 'ahmad.rizky@bmkg.go.id',
      passwordHash: adminHash,
      role: Role.ADMIN,
    },
  });

  const stKemayoran = await prisma.station.upsert({
    where: { stationCode: 'ST-MET-KMY-01' },
    update: {},
    create: {
      stationCode: 'ST-MET-KMY-01',
      wmoId: 'WMO-96745',
      locationName: 'Stasiun Meteorologi Kelas I Kemayoran',
      latitude: -6.1558,
      longitude: 106.8414,
    },
  });

  const stKepSeribu = await prisma.station.upsert({
    where: { stationCode: 'ST-GEO-KPS-02' },
    update: {},
    create: {
      stationCode: 'ST-GEO-KPS-02',
      wmoId: 'WMO-96743',
      locationName: 'Stasiun Geofisika Kepulauan Seribu',
      latitude: -5.7447,
      longitude: 106.6133,
    },
  });

  const stPriok = await prisma.station.upsert({
    where: { stationCode: 'ST-MAR-PRK-03' },
    update: {},
    create: {
      stationCode: 'ST-MAR-PRK-03',
      wmoId: 'WMO-96741',
      locationName: 'Stasiun Meteorologi Maritim Tanjung Priok',
      latitude: -6.1075,
      longitude: 106.8805,
    },
  });

  const stBogor = await prisma.station.upsert({
    where: { stationCode: 'ST-KLI-BGR-04' },
    update: {},
    create: {
      stationCode: 'ST-KLI-BGR-04',
      wmoId: 'WMO-96753',
      locationName: 'Stasiun Klimatologi Jawa Barat (Bogor)',
      latitude: -6.5519,
      longitude: 106.7561,
    },
  });

  // Katalog MainEquipmentUnit terklasifikasi per Divisi & Matra
  // Catatan: Beberapa unit alat yang sama diperbolehkan memiliki nama & foto yang sama,
  // dibedakan oleh equipmentCode dan bmnNumber.
  const mainEquipmentSeed = [
    // ==================== DIVISI: METEOROLOGI (DARAT, LAUT, UDARA) ====================
    {
      equipmentCode: 'CAL-TH-01',
      bmnNumber: '3.08.01.04.001',
      name: 'Vaisala HMP155 Thermo-Hygrometer',
      category: 'Sensor Utama',
      division: 'METEOROLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/vaisala-hmp155.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'BAR-02-DIG',
      bmnNumber: '3.08.01.04.002',
      name: 'Barometer Digital Vaisala PTB330',
      category: 'Sensor Utama',
      division: 'METEOROLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/vaisala-ptb330.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'BAR-03-DIG',
      bmnNumber: '3.08.01.04.003',
      name: 'Barometer Digital Vaisala PTB330',
      category: 'Sensor Utama',
      division: 'METEOROLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/vaisala-ptb330.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'LPT-FLD-04',
      bmnNumber: '3.10.01.02.004',
      name: 'Laptop Akuisisi Data Lapangan Rugged',
      category: 'Laptop & Komputer',
      division: 'METEOROLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/laptop-rugged.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'ANM-ULTR-05',
      bmnNumber: '3.08.01.04.005',
      name: 'Ultrasonic Anemometer Gill WindSonic',
      category: 'Sensor Utama',
      division: 'METEOROLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/gill-windsonic.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'ANM-ULTR-06',
      bmnNumber: '3.08.01.04.006',
      name: 'Ultrasonic Anemometer Gill WindSonic',
      category: 'Sensor Utama',
      division: 'METEOROLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/gill-windsonic.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'AWS-DATALOG-12',
      bmnNumber: '3.08.02.01.012',
      name: 'Data Logger Campbell Scientific CR1000X',
      category: 'Elektronik Akuisisi',
      division: 'METEOROLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/cr1000x-logger.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'MET-LAU-AWS-01',
      bmnNumber: '3.08.03.01.001',
      name: 'Marine AWS & Wave Buoy Telemetry Unit',
      category: 'Sensor Maritim',
      division: 'METEOROLOGI',
      matra: 'LAUT',
      photoUrl: '/images/catalog/gill-windsonic.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'MET-LAU-BAR-02',
      bmnNumber: '3.08.03.01.002',
      name: 'Marine Barometer Digital Vaisala PTB330',
      category: 'Sensor Maritim',
      division: 'METEOROLOGI',
      matra: 'LAUT',
      photoUrl: '/images/catalog/vaisala-ptb330.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'MET-UDR-RS-01',
      bmnNumber: '3.08.04.02.001',
      name: 'Radiosonde Ground Receiver Vaisala MW41',
      category: 'Aerologi / Udara Atas',
      division: 'METEOROLOGI',
      matra: 'UDARA',
      photoUrl: '/images/catalog/cr1000x-logger.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'MET-UDR-ANT-02',
      bmnNumber: '3.08.04.02.002',
      name: 'Upper-Air Telemetry Antenna & Receiver',
      category: 'Aerologi / Udara Atas',
      division: 'METEOROLOGI',
      matra: 'UDARA',
      photoUrl: '/images/catalog/vaisala-hmp155.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },

    // ==================== DIVISI: KLIMATOLOGI (DARAT, LAUT, UDARA) ====================
    {
      equipmentCode: 'PYR-SOL-01',
      bmnNumber: '3.09.01.01.001',
      name: 'Pyranometer Sensor Radiasi Surya CMP11',
      category: 'Sensor Radiasi',
      division: 'KLIMATOLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/pyranometer-cmp11.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
      lastNotes: 'Kubah kaca berembun saat pengecekan terakhir.',
    },
    {
      equipmentCode: 'PYR-SOL-02',
      bmnNumber: '3.09.01.01.002',
      name: 'Pyranometer Sensor Radiasi Surya CMP11',
      category: 'Sensor Radiasi',
      division: 'KLIMATOLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/pyranometer-cmp11.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'KLI-DRT-ARG-03',
      bmnNumber: '3.09.01.02.003',
      name: 'Tipping Bucket Rain Gauge & Logger Set',
      category: 'Sensor Curah Hujan',
      division: 'KLIMATOLOGI',
      matra: 'DARAT',
      photoUrl: '/images/catalog/cr1000x-logger.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'KLI-LAU-SST-01',
      bmnNumber: '3.09.02.01.001',
      name: 'Sea Surface Temperature & Salinity Logger',
      category: 'Sensor Iklim Maritim',
      division: 'KLIMATOLOGI',
      matra: 'LAUT',
      photoUrl: '/images/catalog/vaisala-hmp155.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'KLI-UDR-AERO-01',
      bmnNumber: '3.09.03.01.001',
      name: 'Aerosol Optical & Air Quality Profiler',
      category: 'Sensor Atmosfer Atas',
      division: 'KLIMATOLOGI',
      matra: 'UDARA',
      photoUrl: '/images/catalog/pyranometer-cmp11.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },

    // ==================== DIVISI: GEOFISIKA (HANYA DARAT & UDARA — TANPA LAUT) ====================
    {
      equipmentCode: 'GEO-DRT-SEI-01',
      bmnNumber: '3.11.01.01.001',
      name: 'Broadband Seismograph Nanometrics Trillium',
      category: 'Seismologi',
      division: 'GEOFISIKA',
      matra: 'DARAT',
      photoUrl: '/images/catalog/cr1000x-logger.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'GEO-DRT-SEI-02',
      bmnNumber: '3.11.01.01.002',
      name: 'Broadband Seismograph Nanometrics Trillium',
      category: 'Seismologi',
      division: 'GEOFISIKA',
      matra: 'DARAT',
      photoUrl: '/images/catalog/cr1000x-logger.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'GEO-DRT-MAG-03',
      bmnNumber: '3.11.01.02.003',
      name: 'Proton Precession Magnetometer Portable',
      category: 'Geomagnet',
      division: 'GEOFISIKA',
      matra: 'DARAT',
      photoUrl: '/images/catalog/vaisala-ptb330.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'GEO-UDR-VTOL-01',
      bmnNumber: '3.11.02.01.001',
      name: 'Drone VTOL Photogrammetry & LiDAR Survey',
      category: 'Wahana Udara Geofisika',
      division: 'GEOFISIKA',
      matra: 'UDARA',
      photoUrl: '/images/catalog/laptop-rugged.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'GEO-UDR-VTOL-02',
      bmnNumber: '3.11.02.01.002',
      name: 'Drone VTOL Photogrammetry & LiDAR Survey',
      category: 'Wahana Udara Geofisika',
      division: 'GEOFISIKA',
      matra: 'UDARA',
      photoUrl: '/images/catalog/laptop-rugged.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
  ];

  const mainUnits: Record<string, number> = {};
  for (const item of mainEquipmentSeed) {
    const record = await prisma.mainEquipmentUnit.upsert({
      where: { equipmentCode: item.equipmentCode },
      update: {
        bmnNumber: item.bmnNumber,
        name: item.name,
        category: item.category,
        division: item.division,
        matra: item.matra,
        photoUrl: item.photoUrl,
        availability: item.availability,
        condition: item.condition,
        lastNotes: item.lastNotes ?? null,
      },
      create: item,
    });
    mainUnits[item.equipmentCode] = record.id;
  }

  // Bersihkan nama katalog pendukung lama yang tidak berbasis Set jika belum terpakai,
  // atau migrasikan namanya ke katalog berbasis "Set"
  const oldToNewSupportMap: Record<string, string> = {
    'Obeng Presisi Set': 'Toolkit Obeng Presisi Set',
    'Kunci Pas & Tang Kombinasi': 'Kunci Pas & Tang Set',
    'Gunting & Kabel Ekstensi Lapangan': 'Gunting & Kabel Ekstensi Set',
  };
  for (const [oldName, newName] of Object.entries(oldToNewSupportMap)) {
    const oldCat = await prisma.supportEquipmentCatalog.findUnique({ where: { name: oldName } });
    const newCat = await prisma.supportEquipmentCatalog.findUnique({ where: { name: newName } });
    if (oldCat && !newCat) {
      await prisma.supportEquipmentCatalog.update({
        where: { id: oldCat.id },
        data: { name: newName, unit: 'Set' },
      });
    }
  }

  const supportSeed = [
    {
      name: 'Gunting & Kabel Ekstensi Set',
      photoUrl: '/images/catalog/kabel-gunting.svg',
      unit: 'Set',
      totalStock: 20,
      availableQty: 15,
    },
    {
      name: 'Kunci Pas & Tang Set',
      photoUrl: '/images/catalog/kunci-pas-set.svg',
      unit: 'Set',
      totalStock: 16,
      availableQty: 12,
    },
    {
      name: 'Toolkit Obeng Presisi Set',
      photoUrl: '/images/catalog/obeng-set.svg',
      unit: 'Set',
      totalStock: 30,
      availableQty: 20,
    },
    {
      name: 'Waterpass & Kompas Set',
      photoUrl: '/images/catalog/kunci-pas-set.svg',
      unit: 'Set',
      totalStock: 14,
      availableQty: 14,
    },
    {
      name: 'Kit Pembersih Sensor Set',
      photoUrl: '/images/catalog/obeng-set.svg',
      unit: 'Set',
      totalStock: 18,
      availableQty: 18,
    },
    {
      name: 'APD & Harness Set',
      photoUrl: '/images/catalog/kabel-gunting.svg',
      unit: 'Set',
      totalStock: 12,
      availableQty: 12,
    },
  ];

  const supportCatalog: Record<string, number> = {};
  for (const item of supportSeed) {
    const record = await prisma.supportEquipmentCatalog.upsert({
      where: { name: item.name },
      update: {
        unit: 'Set',
        photoUrl: item.photoUrl,
        totalStock: item.totalStock,
        availableQty: item.availableQty,
      },
      create: item,
    });
    supportCatalog[item.name] = record.id;
  }

  // Tiket 1: SRV-2026-001 (ON_SURVEY)
  const survey1 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-001' },
    update: {
      division: 'METEOROLOGI',
      matras: JSON.stringify(['DARAT']),
      province: 'DKI Jakarta',
      city: 'Kota Jakarta Pusat',
      district: 'Kemayoran',
      locationDetail: 'Taman Alat Stasiun Meteorologi Kelas I Kemayoran, Jl. Angkasa I No. 2',
    },
    create: {
      surveyCode: 'SRV-2026-001',
      title: 'Kalibrasi & Interkomparasi Sensor AWS Stasiun Kemayoran',
      division: 'METEOROLOGI',
      matras: JSON.stringify(['DARAT']),
      status: SurveyStatus.ON_SURVEY,
      stationId: stKemayoran.id,
      stationCode: stKemayoran.stationCode,
      province: 'DKI Jakarta',
      city: 'Kota Jakarta Pusat',
      district: 'Kemayoran',
      locationDetail: 'Taman Alat Stasiun Meteorologi Kelas I Kemayoran, Jl. Angkasa I No. 2',
      locationName: stKemayoran.locationName,
      latitude: stKemayoran.latitude,
      longitude: stKemayoran.longitude,
      plannedDeparture: new Date('2026-03-01T07:30:00+07:00'),
      plannedReturn: new Date('2026-03-05T17:00:00+07:00'),
      actualDeparture: new Date('2026-03-01T07:30:00+07:00'),
      leaderName: userBudi.name,
      leaderNip: userBudi.nip,
      createdById: userBudi.id,
      verifiedByAdminId: adminAhmad.id,
      verifiedAt: new Date('2026-02-28T15:30:00+07:00'),
    },
  });

  await prisma.surveyTeamMember.deleteMany({ where: { surveyId: survey1.id } });
  await prisma.surveyTeamMember.createMany({
    data: [
      {
        surveyId: survey1.id,
        memberName: 'Johanes Kevin, S.Tr.Inst',
        memberNip: '199408142019021002',
        institution: 'BMKG',
        roleInTeam: 'Teknisi Uji Alat',
      },
      {
        surveyId: survey1.id,
        memberName: 'Rizwan Pratama, A.Md.Inst',
        memberNip: '199601112020121003',
        institution: 'BMKG',
        roleInTeam: 'Anggota Tim',
      },
      {
        surveyId: survey1.id,
        memberName: 'Nadia Putri, S.Tr.Met',
        memberNip: null,
        institution: 'STMKG',
        roleInTeam: 'Peneliti Magang',
      },
    ],
  });

  await ensureFourDocumentSlots(survey1.id, {
    APPROVAL_LETTER: {
      documentNumber: 'SP-UNIT/BMKG/II/2026/014',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      fileSizeByte: 1258291,
      mimeType: 'application/pdf',
      isUploaded: true,
      isVerified: true,
      verifiedById: adminAhmad.id,
      verifiedAt: new Date('2026-02-28T15:30:00+07:00'),
    },
    BMN_EXIT_PERMIT: {
      documentNumber: 'SIK-BMN/BMKG/2026/091',
      fileUrl: '/uploads/documents/Surat_Izin_Keluar_BMN_091.pdf',
      fileSizeByte: 1887436,
      mimeType: 'application/pdf',
      isUploaded: true,
      isVerified: true,
      verifiedById: adminAhmad.id,
      verifiedAt: new Date('2026-02-28T15:30:00+07:00'),
    },
  });

  for (const code of ['CAL-TH-01', 'BAR-02-DIG', 'LPT-FLD-04']) {
    await prisma.surveyMainItem.upsert({
      where: { surveyId_mainUnitId: { surveyId: survey1.id, mainUnitId: mainUnits[code] } },
      update: {},
      create: {
        surveyId: survey1.id,
        mainUnitId: mainUnits[code],
        preTestStatus: PreTestStatus.LOLOS,
        preTestNotes: 'Tegangan baterai 12.6V normal, fungsi rekam data logger aktif.',
        testedById: userBudi.id,
        testedAt: new Date('2026-02-28T10:00:00+07:00'),
      },
    });
  }

  const supportUsage1 = [
    { name: 'Toolkit Obeng Presisi Set', qty: 10 },
    { name: 'Kunci Pas & Tang Set', qty: 4 },
    { name: 'Gunting & Kabel Ekstensi Set', qty: 5 },
  ];
  for (const s of supportUsage1) {
    await prisma.surveySupportItem.upsert({
      where: {
        surveyId_supportCatalogId: {
          surveyId: survey1.id,
          supportCatalogId: supportCatalog[s.name],
        },
      },
      update: {},
      create: {
        surveyId: survey1.id,
        supportCatalogId: supportCatalog[s.name],
        qtyBrought: s.qty,
        preCheckStatus: SupportPreCheckStatus.SIAP,
        preCheckNotes: 'Jumlah fisik perkakas Set lengkap.',
      },
    });
  }

  // Tiket 2: SRV-2026-002 (WAITING_ADMIN_VERIFY)
  const survey2 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-002' },
    update: {
      division: 'METEOROLOGI',
      matras: JSON.stringify(['DARAT', 'LAUT']),
      province: 'DKI Jakarta',
      city: 'Kabupaten Kepulauan Seribu',
      district: 'Kepulauan Seribu Utara',
      locationDetail: 'Pos Pengamatan Cuaca Maritim & Dermaga Pulau Pramuka',
    },
    create: {
      surveyCode: 'SRV-2026-002',
      title: 'Pemeliharaan & Kalibrasi Sensor Cuaca Kepulauan Seribu',
      division: 'METEOROLOGI',
      matras: JSON.stringify(['DARAT', 'LAUT']),
      status: SurveyStatus.WAITING_ADMIN_VERIFY,
      stationId: stKepSeribu.id,
      stationCode: stKepSeribu.stationCode,
      province: 'DKI Jakarta',
      city: 'Kabupaten Kepulauan Seribu',
      district: 'Kepulauan Seribu Utara',
      locationDetail: 'Pos Pengamatan Cuaca Maritim & Dermaga Pulau Pramuka',
      locationName: stKepSeribu.locationName,
      latitude: stKepSeribu.latitude,
      longitude: stKepSeribu.longitude,
      plannedDeparture: new Date('2026-03-10T08:00:00+07:00'),
      plannedReturn: new Date('2026-03-14T17:00:00+07:00'),
      leaderName: userKevin.name,
      leaderNip: userKevin.nip,
      createdById: userKevin.id,
    },
  });

  await ensureFourDocumentSlots(survey2.id, {
    APPROVAL_LETTER: {
      documentNumber: 'SP-UNIT/BMKG/III/2026/021',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      isUploaded: true,
      isVerified: false,
    },
    BMN_EXIT_PERMIT: {
      documentNumber: 'SIK-BMN/BMKG/2026/104',
      fileUrl: '/uploads/documents/Surat_Izin_Keluar_BMN_091.pdf',
      isUploaded: true,
      isVerified: false,
    },
  });

  await prisma.surveyMainItem.upsert({
    where: {
      surveyId_mainUnitId: { surveyId: survey2.id, mainUnitId: mainUnits['ANM-ULTR-05'] },
    },
    update: {},
    create: {
      surveyId: survey2.id,
      mainUnitId: mainUnits['ANM-ULTR-05'],
      preTestStatus: PreTestStatus.LOLOS,
      preTestNotes: 'Transduser ultrasonik normal.',
      testedById: userKevin.id,
      testedAt: new Date(),
    },
  });

  // Tiket 3: SRV-2026-003 (POSTPONED)
  const survey3 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-003' },
    update: {
      division: 'KLIMATOLOGI',
      matras: JSON.stringify(['DARAT']),
      province: 'DKI Jakarta',
      city: 'Kota Jakarta Utara',
      district: 'Tanjung Priok',
      locationDetail: 'Area Pelabuhan Tanjung Priok Dermaga Nusantara II',
    },
    create: {
      surveyCode: 'SRV-2026-003',
      title: 'Inspeksi Sensor Radiasi & AWS Maritim Tanjung Priok',
      division: 'KLIMATOLOGI',
      matras: JSON.stringify(['DARAT']),
      status: SurveyStatus.POSTPONED,
      stationId: stPriok.id,
      stationCode: stPriok.stationCode,
      province: 'DKI Jakarta',
      city: 'Kota Jakarta Utara',
      district: 'Tanjung Priok',
      locationDetail: 'Area Pelabuhan Tanjung Priok Dermaga Nusantara II',
      locationName: stPriok.locationName,
      latitude: stPriok.latitude,
      longitude: stPriok.longitude,
      plannedDeparture: new Date('2026-03-18T08:00:00+07:00'),
      plannedReturn: new Date('2026-03-20T17:00:00+07:00'),
      leaderName: userBudi.name,
      leaderNip: userBudi.nip,
      createdById: userBudi.id,
    },
  });

  await ensureFourDocumentSlots(survey3.id);

  await prisma.surveyMainItem.upsert({
    where: {
      surveyId_mainUnitId: { surveyId: survey3.id, mainUnitId: mainUnits['PYR-SOL-01'] },
    },
    update: {},
    create: {
      surveyId: survey3.id,
      mainUnitId: mainUnits['PYR-SOL-01'],
      preTestStatus: PreTestStatus.TERKENDALA,
      preTestNotes:
        'Kubah kaca berembun dan respon tegangan tidak stabil. Menunggu penggantian silica gel & uji ulang.',
      testedById: userBudi.id,
      testedAt: new Date(),
    },
  });

  // Tiket 4: SRV-2026-004 (REVISION_REQUIRED)
  const survey4 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-004' },
    update: {
      division: 'KLIMATOLOGI',
      matras: JSON.stringify(['DARAT', 'UDARA']),
      province: 'Jawa Barat',
      city: 'Kota Bogor',
      district: 'Tanah Sareal',
      locationDetail: 'Komplek Stasiun Klimatologi Jawa Barat, Dramaga / Cimanggu',
    },
    create: {
      surveyCode: 'SRV-2026-004',
      title: 'Pengecekan Akuisisi Data Klimatologi Bogor',
      division: 'KLIMATOLOGI',
      matras: JSON.stringify(['DARAT', 'UDARA']),
      status: SurveyStatus.REVISION_REQUIRED,
      stationId: stBogor.id,
      stationCode: stBogor.stationCode,
      province: 'Jawa Barat',
      city: 'Kota Bogor',
      district: 'Tanah Sareal',
      locationDetail: 'Komplek Stasiun Klimatologi Jawa Barat, Dramaga / Cimanggu',
      locationName: stBogor.locationName,
      latitude: stBogor.latitude,
      longitude: stBogor.longitude,
      plannedDeparture: new Date('2026-03-22T08:00:00+07:00'),
      plannedReturn: new Date('2026-03-25T17:00:00+07:00'),
      leaderName: userBudi.name,
      leaderNip: userBudi.nip,
      createdById: userBudi.id,
      revisionNotes:
        'File Surat Izin Keluar BMN buram dan halaman kedua terpotong. Mohon unggah ulang scan PDF yang jelas.',
    },
  });

  await ensureFourDocumentSlots(survey4.id, {
    APPROVAL_LETTER: {
      documentNumber: 'SP.04/BMKG/II/2026',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      isUploaded: true,
      isVerified: true,
      verifiedById: adminAhmad.id,
      verifiedAt: new Date('2026-03-01T11:30:00+07:00'),
    },
    BMN_EXIT_PERMIT: {
      documentNumber: '408/BMN/LOG/II/2026',
      fileUrl: '/uploads/documents/Surat_Izin_Keluar_BMN_091.pdf',
      isUploaded: true,
      isVerified: false,
      adminNotes: 'Halaman 2 lampiran alat terpotong.',
    },
  });

  console.log(
    '✅ Seeding db_survei selesai! Katalog MainEquipmentUnit (per Divisi & Matra), SupportEquipmentCatalog (Set), dan 4 Tiket Survei (masing-masing 4 slot dokumen) siap digunakan.'
  );
}

main()
  .catch((e) => {
    console.error('❌ Gagal menjalankan seeder db_survei:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
