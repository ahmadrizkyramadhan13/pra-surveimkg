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

async function main() {
  console.log('🌱 Memulai proses seeding database mandiri db_presurvei...');

  const dummyHash = '$2b$10$EpRnTzVlqHNP0.fUbXUwSOyuiXe/QLSUG6xNekdHgTGmrpHEfIoxm';

  const userBudi = await prisma.user.upsert({
    where: { nip: '199104102015031004' },
    update: {},
    create: {
      nip: '199104102015031004',
      name: 'Budi Santoso, S.Tr.',
      email: 'budi.santoso@bmkg.go.id',
      passwordHash: dummyHash,
      role: Role.USER,
    },
  });

  const userKevin = await prisma.user.upsert({
    where: { nip: '199408142019021002' },
    update: {},
    create: {
      nip: '199408142019021002',
      name: 'Johanes Kevin, S.Tr.Inst',
      email: 'johanes.kevin@bmkg.go.id',
      passwordHash: dummyHash,
      role: Role.USER,
    },
  });

  const adminAhmad = await prisma.user.upsert({
    where: { nip: '199905222026031001' },
    update: {},
    create: {
      nip: '199905222026031001',
      name: 'Ahmad Rizky Ramadhan',
      email: 'ahmad.rizky@bmkg.go.id',
      passwordHash: dummyHash,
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

  const mainEquipmentSeed = [
    {
      equipmentCode: 'CAL-TH-01',
      bmnNumber: '3.08.01.04.001',
      name: 'Vaisala HMP155 Thermo-Hygrometer',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/vaisala-hmp155.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'BAR-02-DIG',
      bmnNumber: null,
      name: 'Barometer Digital Vaisala PTB330',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/vaisala-ptb330.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'LPT-FLD-04',
      bmnNumber: '3.10.01.02.004',
      name: 'Laptop Akuisisi Data Lapangan Rugged',
      category: 'Laptop & Komputer',
      photoUrl: '/images/catalog/laptop-rugged.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.DIPINJAM,
    },
    {
      equipmentCode: 'ANM-ULTR-05',
      bmnNumber: '3.08.01.04.005',
      name: 'Ultrasonic Anemometer Gill WindSonic',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/gill-windsonic.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'AWS-DATALOG-12',
      bmnNumber: null,
      name: 'Data Logger Campbell Scientific CR1000X',
      category: 'Elektronik Akuisisi',
      photoUrl: '/images/catalog/cr1000x-logger.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
    },
    {
      equipmentCode: 'PYR-SOL-01',
      bmnNumber: null,
      name: 'Pyranometer Sensor Radiasi Surya CMP11',
      category: 'Sensor Utama',
      photoUrl: '/images/catalog/pyranometer-cmp11.svg',
      condition: UnitCondition.BAIK,
      availability: UnitAvailability.TERSEDIA,
      lastNotes: 'Kubah kaca berembun saat pengecekan terakhir.',
    },
  ];

  const mainUnits: Record<string, number> = {};
  for (const item of mainEquipmentSeed) {
    const record = await prisma.mainEquipmentUnit.upsert({
      where: { equipmentCode: item.equipmentCode },
      update: { availability: item.availability, condition: item.condition },
      create: item,
    });
    mainUnits[item.equipmentCode] = record.id;
  }

  const supportSeed = [
    {
      name: 'Obeng Presisi Set',
      photoUrl: '/images/catalog/obeng-set.svg',
      unit: 'Unit',
      totalStock: 30,
      availableQty: 20,
    },
    {
      name: 'Kunci Pas & Tang Kombinasi',
      photoUrl: '/images/catalog/kunci-pas-set.svg',
      unit: 'Set',
      totalStock: 16,
      availableQty: 12,
    },
    {
      name: 'Gunting & Kabel Ekstensi Lapangan',
      photoUrl: '/images/catalog/kabel-gunting.svg',
      unit: 'Roll',
      totalStock: 20,
      availableQty: 15,
    },
  ];

  const supportCatalog: Record<string, number> = {};
  for (const item of supportSeed) {
    const record = await prisma.supportEquipmentCatalog.upsert({
      where: { name: item.name },
      update: { totalStock: item.totalStock, availableQty: item.availableQty },
      create: item,
    });
    supportCatalog[item.name] = record.id;
  }

  // Tiket 1: SRV-2026-001 (ON_SURVEY)
  const survey1 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-001' },
    update: {},
    create: {
      surveyCode: 'SRV-2026-001',
      title: 'Kalibrasi & Interkomparasi Sensor AWS Stasiun Kemayoran',
      status: SurveyStatus.ON_SURVEY,
      stationId: stKemayoran.id,
      stationCode: stKemayoran.stationCode,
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

  const teamMembers1 = [
    { memberName: 'Johanes Kevin, S.Tr.Inst', memberNip: '199408142019021002', roleInTeam: 'Teknisi Uji Alat' },
    { memberName: 'Rizwan Pratama, A.Md.Inst', memberNip: '199601112020121003', roleInTeam: 'Anggota Tim' },
    { memberName: 'Nadia Putri, S.Tr.Met', memberNip: '199707212021032005', roleInTeam: 'Anggota Tim' },
  ];
  for (const m of teamMembers1) {
    await prisma.surveyTeamMember.upsert({
      where: { surveyId_memberNip: { surveyId: survey1.id, memberNip: m.memberNip } },
      update: {},
      create: { surveyId: survey1.id, ...m },
    });
  }

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey1.id, docType: DocumentType.APPROVAL_LETTER } },
    update: {},
    create: {
      surveyId: survey1.id,
      docType: DocumentType.APPROVAL_LETTER,
      documentNumber: 'SP-UNIT/BMKG/II/2026/014',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      fileSizeByte: 1258291,
      mimeType: 'application/pdf',
      isUploaded: true,
      isVerified: true,
      verifiedById: adminAhmad.id,
      verifiedAt: new Date('2026-02-28T15:30:00+07:00'),
    },
  });

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey1.id, docType: DocumentType.BMN_EXIT_PERMIT } },
    update: {},
    create: {
      surveyId: survey1.id,
      docType: DocumentType.BMN_EXIT_PERMIT,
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
        preTestNotes: 'Lolos pengecekan fungsi laboratorium sebelum keberangkatan.',
        testedById: userBudi.id,
        testedAt: new Date('2026-02-28T10:00:00+07:00'),
      },
    });
  }

  const supportUsage1 = [
    { name: 'Obeng Presisi Set', qty: 10 },
    { name: 'Kunci Pas & Tang Kombinasi', qty: 4 },
    { name: 'Gunting & Kabel Ekstensi Lapangan', qty: 5 },
  ];
  for (const s of supportUsage1) {
    await prisma.surveySupportItem.upsert({
      where: { surveyId_supportCatalogId: { surveyId: survey1.id, supportCatalogId: supportCatalog[s.name] } },
      update: {},
      create: {
        surveyId: survey1.id,
        supportCatalogId: supportCatalog[s.name],
        qtyBrought: s.qty,
        preCheckStatus: SupportPreCheckStatus.SIAP,
        preCheckNotes: 'Jumlah fisik perkakas lengkap.',
      },
    });
  }

  // Tiket 2: SRV-2026-002 (WAITING_ADMIN_VERIFY)
  const survey2 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-002' },
    update: {},
    create: {
      surveyCode: 'SRV-2026-002',
      title: 'Pemeliharaan & Kalibrasi Sensor Cuaca Kepulauan Seribu',
      status: SurveyStatus.WAITING_ADMIN_VERIFY,
      stationId: stKepSeribu.id,
      stationCode: stKepSeribu.stationCode,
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

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey2.id, docType: DocumentType.APPROVAL_LETTER } },
    update: {},
    create: {
      surveyId: survey2.id,
      docType: DocumentType.APPROVAL_LETTER,
      documentNumber: 'SP-UNIT/BMKG/III/2026/021',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      isUploaded: true,
      isVerified: false,
    },
  });

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey2.id, docType: DocumentType.BMN_EXIT_PERMIT } },
    update: {},
    create: {
      surveyId: survey2.id,
      docType: DocumentType.BMN_EXIT_PERMIT,
      documentNumber: 'SIK-BMN/BMKG/2026/104',
      fileUrl: '/uploads/documents/Surat_Izin_Keluar_BMN_091.pdf',
      isUploaded: true,
      isVerified: false,
    },
  });

  await prisma.surveyMainItem.upsert({
    where: { surveyId_mainUnitId: { surveyId: survey2.id, mainUnitId: mainUnits['ANM-ULTR-05'] } },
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
    update: {},
    create: {
      surveyCode: 'SRV-2026-003',
      title: 'Inspeksi Sensor Radiasi & AWS Maritim Tanjung Priok',
      status: SurveyStatus.POSTPONED,
      stationId: stPriok.id,
      stationCode: stPriok.stationCode,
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

  await prisma.surveyMainItem.upsert({
    where: { surveyId_mainUnitId: { surveyId: survey3.id, mainUnitId: mainUnits['PYR-SOL-01'] } },
    update: {},
    create: {
      surveyId: survey3.id,
      mainUnitId: mainUnits['PYR-SOL-01'],
      preTestStatus: PreTestStatus.TERKENDALA,
      preTestNotes: 'Kubah kaca berembun dan respon tegangan tidak stabil. Menunggu penggantian silica gel & uji ulang.',
      testedById: userBudi.id,
      testedAt: new Date(),
    },
  });

  // Tiket 4: SRV-2026-004 (REVISION_REQUIRED / NEEDS_REVISION)
  const survey4 = await prisma.survey.upsert({
    where: { surveyCode: 'SRV-2026-004' },
    update: {},
    create: {
      surveyCode: 'SRV-2026-004',
      title: 'Pengecekan Akuisisi Data Klimatologi Bogor',
      status: SurveyStatus.REVISION_REQUIRED,
      stationId: stBogor.id,
      stationCode: stBogor.stationCode,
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

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey4.id, docType: DocumentType.APPROVAL_LETTER } },
    update: {},
    create: {
      surveyId: survey4.id,
      docType: DocumentType.APPROVAL_LETTER,
      documentNumber: 'SP.04/BMKG/II/2026',
      fileUrl: '/uploads/documents/Surat_Persetujuan_Unit_KMY.pdf',
      isUploaded: true,
      isVerified: true,
      verifiedById: adminAhmad.id,
      verifiedAt: new Date('2026-03-01T11:30:00+07:00'),
    },
  });

  await prisma.surveyDocument.upsert({
    where: { surveyId_docType: { surveyId: survey4.id, docType: DocumentType.BMN_EXIT_PERMIT } },
    update: {},
    create: {
      surveyId: survey4.id,
      docType: DocumentType.BMN_EXIT_PERMIT,
      documentNumber: '408/BMN/LOG/II/2026',
      fileUrl: '/uploads/documents/Surat_Izin_Keluar_BMN_091.pdf',
      isUploaded: true,
      isVerified: false,
      adminNotes: 'Halaman 2 lampiran alat terpotong.',
    },
  });

  console.log('✅ Seeding db_presurvei selesai! 4 Tiket Survei, Katalog Alat Utama & Pendukung siap digunakan.');
}

main()
  .catch((e) => {
    console.error('❌ Gagal menjalankan seeder db_presurvei:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
