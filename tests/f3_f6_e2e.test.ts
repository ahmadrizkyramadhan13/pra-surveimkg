import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../src/server/app';
import { prisma } from '../src/server/prisma';

describe('Fase F3, F4, F5 & F6 — Uji Alat, Verifikasi Atomik Admin, Ceklis Pengembalian, Katalog & Public Sync API', () => {
  const agent = request.agent(app);
  let testSurveyCode = '';
  let testMainUnit1Id = 0; // ANM-ULTR-05
  let testMainUnit2Id = 0; // PYR-SOL-01
  let testSupportCatId = 0;
  let initialSupportTotalStock = 0;
  let initialSupportAvailableQty = 0;
  let createdCatalogMainCode = 'TEST-SNS-99';

  afterAll(async () => {
    // Bersihkan tiket uji dan pulihkan stok katalog master agar idempotent
    if (testSurveyCode) {
      await prisma.survey.deleteMany({
        where: { surveyCode: testSurveyCode },
      });
    }
    await prisma.mainEquipmentUnit.deleteMany({
      where: { equipmentCode: createdCatalogMainCode },
    });
    if (testMainUnit1Id) {
      await prisma.mainEquipmentUnit.update({
        where: { id: testMainUnit1Id },
        data: { condition: 'BAIK', availability: 'TERSEDIA' },
      });
    }
    if (testMainUnit2Id) {
      await prisma.mainEquipmentUnit.update({
        where: { id: testMainUnit2Id },
        data: { condition: 'BAIK', availability: 'TERSEDIA' },
      });
    }
    if (testSupportCatId) {
      await prisma.supportEquipmentCatalog.update({
        where: { id: testSupportCatId },
        data: {
          totalStock: initialSupportTotalStock,
          availableQty: initialSupportAvailableQty,
        },
      });
    }
  });

  it('F3.1 — Persiapan Tiket Baru Langkah 1 & Langkah 2 (Upload 2 Surat Otomatis Terceklis)', async () => {
    await prisma.survey.deleteMany({
      where: { surveyCode: 'SRV-2026-099' },
    });
    await prisma.mainEquipmentUnit.deleteMany({
      where: { equipmentCode: createdCatalogMainCode },
    });

    // Login sebagai USER
    await agent.post('/api/auth/demo-switch').send({ role: 'USER' });

    // Ambil unit katalog yang TERSEDIA dan BAIK
    const catRes = await agent.get('/api/catalog');
    expect(catRes.status).toBe(200);

    const anmUnit = catRes.body.mainUnits.find(
      (u: { equipmentCode: string }) => u.equipmentCode === 'ANM-ULTR-05'
    );
    const pyrUnit = catRes.body.mainUnits.find(
      (u: { equipmentCode: string }) => u.equipmentCode === 'PYR-SOL-01'
    );
    expect(anmUnit).toBeDefined();
    expect(pyrUnit).toBeDefined();
    testMainUnit1Id = anmUnit.id;
    testMainUnit2Id = pyrUnit.id;

    // Pastikan kedua unit dalam kondisi BAIK & TERSEDIA sebelum tes
    await prisma.mainEquipmentUnit.updateMany({
      where: { id: { in: [testMainUnit1Id, testMainUnit2Id] } },
      data: { condition: 'BAIK', availability: 'TERSEDIA' },
    });

    const supportCat = catRes.body.supportCatalogs[0];
    expect(supportCat).toBeDefined();
    testSupportCatId = supportCat.id;
    initialSupportTotalStock = supportCat.totalStock;
    initialSupportAvailableQty = supportCat.availableQty;

    // Buat tiket survei baru pada rentang tanggal bebas bentrok (Desember 2026)
    const createRes = await agent.post('/api/surveys').send({
      surveyCode: 'SRV-2026-099',
      title: 'Survei E2E Fase F3-F6 Kalibrasi AWS Bogor',
      division: 'KLIMATOLOGI',
      matras: ['DARAT'],
      province: 'Jawa Barat',
      city: 'Kota Bogor',
      district: 'Tanah Sareal',
      locationDetail: 'Stasiun Klimatologi Jawa Barat, Bogor',
      locationName: 'Stasiun Klimatologi Bogor, Jawa Barat',
      latitude: -6.6524,
      longitude: 106.7891,
      stationCode: 'ST-KLI-BGR-04',
      plannedDeparture: '2026-12-10',
      plannedReturn: '2026-12-14',
      leaderName: 'Budi Santoso, S.Tr.Inst',
      leaderNip: '199104102015031004',
      teamMembers: [
        {
          memberName: 'Hendra Wijaya, S.T.',
          memberNip: '199408172019021003',
          institution: 'BMKG',
        },
        {
          memberName: 'Dewi Anggraini',
          memberNip: null,
          institution: 'IPB University',
          roleInTeam: 'Mitra Akademik',
        },
      ],
    });

    expect(createRes.status).toBe(201);
    testSurveyCode = createRes.body.survey.surveyCode;
    expect(testSurveyCode).toBeTruthy();

    // Upload 2 Surat Wajib (APPROVAL_LETTER & BMN_EXIT_PERMIT)
    const pdfBuf = Buffer.from('%PDF-1.4\n%Surat E2E BMKG\n%%EOF\n');
    const up1 = await agent
      .post(`/api/surveys/${testSurveyCode}/documents`)
      .field('docType', 'APPROVAL_LETTER')
      .field('documentNumber', 'B/KP.01.00/901/KB/XII/2026')
      .attach('file', pdfBuf, {
        filename: 'surat_persetujuan_e2e.pdf',
        contentType: 'application/pdf',
      });
    expect(up1.status).toBe(200);
    expect(up1.body.document.isUploaded).toBe(true);

    const up2 = await agent
      .post(`/api/surveys/${testSurveyCode}/documents`)
      .field('docType', 'BMN_EXIT_PERMIT')
      .field('documentNumber', 'PL.02.04/902/KBMN/XII/2026')
      .attach('file', pdfBuf, {
        filename: 'surat_izin_bmn_e2e.pdf',
        contentType: 'application/pdf',
      });
    expect(up2.status).toBe(200);
    expect(up2.body.document.isUploaded).toBe(true);
  });

  it('F3.2 — Langkah 3 Uji Alat: Jika >= 1 alat berstatus TERKENDALA maka otomatis POSTPONED dan pengajuan dikunci', async () => {
    const step3Res = await agent.put(`/api/surveys/${testSurveyCode}/step3`).send({
      mainItems: [
        {
          mainUnitId: testMainUnit1Id,
          preTestStatus: 'LOLOS',
          preTestNotes: 'Transduser ultrasonik normal',
        },
        {
          mainUnitId: testMainUnit2Id,
          preTestStatus: 'TERKENDALA',
          preTestNotes: 'Kubah kaca pyranometer berembun, perlu penggantian desiccant',
        },
      ],
      supportItems: [
        {
          catalogId: testSupportCatId,
          qtyBrought: 3,
          preCheckStatus: 'SIAP',
          preCheckNotes: 'Toolkit lengkap',
        },
      ],
    });

    expect(step3Res.status).toBe(200);
    expect(step3Res.body.hasTerkendala).toBe(true);
    expect(step3Res.body.survey.status).toBe('POSTPONED');

    // Coba submit ke Admin saat status POSTPONED / ada TERKENDALA -> harus ditolak 400
    const submitLocked = await agent.post(`/api/surveys/${testSurveyCode}/submit`).send({});
    expect(submitLocked.status).toBe(400);
    expect(submitLocked.body.error).toContain('TERKENDALA');
  });

  it('F3.3 — Langkah 3 Uji Alat: Menolak pengajuan jika masih ada alat berstatus BELUM_DIUJI', async () => {
    const step3Res = await agent.put(`/api/surveys/${testSurveyCode}/step3`).send({
      mainItems: [
        {
          mainUnitId: testMainUnit1Id,
          preTestStatus: 'LOLOS',
          preTestNotes: 'Normal',
        },
        {
          mainUnitId: testMainUnit2Id,
          preTestStatus: 'BELUM_DIUJI',
          preTestNotes: '',
        },
      ],
      supportItems: [
        {
          catalogId: testSupportCatId,
          qtyBrought: 3,
          preCheckStatus: 'SIAP',
          preCheckNotes: 'Siap',
        },
      ],
    });

    expect(step3Res.status).toBe(200);
    expect(step3Res.body.survey.status).toBe('DRAFT');

    const submitUntested = await agent.post(`/api/surveys/${testSurveyCode}/submit`).send({});
    expect(submitUntested.status).toBe(400);
    expect(submitUntested.body.error).toContain('BELUM_DIUJI');
  });

  it('F3.4 — Langkah 3 & 4: 100% Alat LOLOS/SIAP (dengan testedAt) + 2 Surat Wajib Terunggah berhasil diajukan ke WAITING_ADMIN_VERIFY', async () => {
    const customTestedAt = '2026-12-09T09:00:00.000Z';
    const step3Ok = await agent.put(`/api/surveys/${testSurveyCode}/step3`).send({
      mainItems: [
        {
          mainUnitId: testMainUnit1Id,
          preTestStatus: 'LOLOS',
          preTestNotes: 'Kalibrasi zero wind 0.00 m/s akurat',
          testedAt: customTestedAt,
        },
        {
          mainUnitId: testMainUnit2Id,
          preTestStatus: 'LOLOS',
          preTestNotes: 'Desiccant telah diganti baru, respon tegangan normal',
          testedAt: customTestedAt,
        },
      ],
      supportItems: [
        {
          catalogId: testSupportCatId,
          qtyBrought: 3,
          preCheckStatus: 'SIAP',
          preCheckNotes: '3 Set siap dibawa',
        },
      ],
    });

    expect(step3Ok.status).toBe(200);
    expect(step3Ok.body.hasTerkendala).toBe(false);
    expect(step3Ok.body.survey.mainItems[0].testedAt).toBe(customTestedAt);

    const submitOk = await agent.post(`/api/surveys/${testSurveyCode}/submit`).send({});
    expect(submitOk.status).toBe(200);
    expect(submitOk.body.survey.status).toBe('WAITING_ADMIN_VERIFY');
  });

  it('F4.1 — Admin mengembalikan untuk revisi (wajib revisionNotes -> REVISION_REQUIRED) lalu User mengajukan ulang', async () => {
    await agent.post('/api/auth/demo-switch').send({ role: 'ADMIN' });

    // Tolak tanpa catatan revisi -> harus 400
    const rejectEmpty = await agent
      .post(`/api/admin/surveys/${testSurveyCode}/reject`)
      .send({ revisionNotes: '   ' });
    expect(rejectEmpty.status).toBe(400);

    // Tolak dengan catatan revisi -> 200 & status REVISION_REQUIRED
    const rejectOk = await agent.post(`/api/admin/surveys/${testSurveyCode}/reject`).send({
      revisionNotes: 'Mohon perjelas lampiran nomor seri di Surat Izin Keluar BMN.',
    });
    expect(rejectOk.status).toBe(200);
    expect(rejectOk.body.survey.status).toBe('REVISION_REQUIRED');
    expect(rejectOk.body.survey.revisionNotes).toContain('Surat Izin Keluar BMN');

    // User mengajukan ulang setelah perbaikan
    await agent.post('/api/auth/demo-switch').send({ role: 'USER' });
    const resubmit = await agent.post(`/api/surveys/${testSurveyCode}/submit`).send({});
    expect(resubmit.status).toBe(200);
    expect(resubmit.body.survey.status).toBe('WAITING_ADMIN_VERIFY');
  });

  it('F4.2 & F4.3 — Admin Verifikasi 2 Surat & Transaksi Atomik Setujui Keberangkatan (ON_SURVEY)', async () => {
    await agent.post('/api/auth/demo-switch').send({ role: 'ADMIN' });

    // Coba setujui sebelum kedua surat diverifikasi -> harus ditolak 400
    const approveBeforeVerify = await agent
      .post(`/api/admin/surveys/${testSurveyCode}/approve`)
      .send({});
    expect(approveBeforeVerify.status).toBe(400);
    expect(approveBeforeVerify.body.error).toContain('isVerified');

    // Verifikasi kedua surat
    const v1 = await agent
      .patch(`/api/admin/surveys/${testSurveyCode}/documents/APPROVAL_LETTER/verify`)
      .send({ isVerified: true, adminNotes: 'Surat Persetujuan sah.' });
    expect(v1.status).toBe(200);
    expect(v1.body.document.isVerified).toBe(true);

    const v2 = await agent
      .patch(`/api/admin/surveys/${testSurveyCode}/documents/BMN_EXIT_PERMIT/verify`)
      .send({ isVerified: true, adminNotes: 'Surat Izin Keluar BMN sah.' });
    expect(v2.status).toBe(200);
    expect(v2.body.document.isVerified).toBe(true);

    // Cek endpoint evaluasi pra-keberangkatan (Real-Time Conflict & Stock Check)
    const evalRes = await agent.get(`/api/admin/surveys/${testSurveyCode}/verify-evaluation`);
    expect(evalRes.status).toBe(200);
    expect(evalRes.body.evaluation.canApprove).toBe(true);

    // Eksekusi Transaksi Atomik Persetujuan Keberangkatan (prisma.$transaction)
    const approveRes = await agent
      .post(`/api/admin/surveys/${testSurveyCode}/approve`)
      .send({ adminNotes: 'Disetujui berangkat ke Bogor.' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.survey.status).toBe('ON_SURVEY');

    // Pastikan Alat Utama berubah menjadi DIPINJAM dan stok Alat Pendukung berkurang 3
    const unit1After = await prisma.mainEquipmentUnit.findUnique({
      where: { id: testMainUnit1Id },
    });
    const unit2After = await prisma.mainEquipmentUnit.findUnique({
      where: { id: testMainUnit2Id },
    });
    expect(unit1After?.availability).toBe('DIPINJAM');
    expect(unit2After?.availability).toBe('DIPINJAM');

    const suppAfter = await prisma.supportEquipmentCatalog.findUnique({
      where: { id: testSupportCatId },
    });
    expect(suppAfter?.availableQty).toBe(initialSupportAvailableQty - 3);
  });

  it('F5.1 — User mengisi Ceklis Pengembalian Alat (validasi rumus ketat & ubah status ke RETURN_CHECKED)', async () => {
    await agent.post('/api/auth/demo-switch').send({ role: 'USER' });

    // Validasi 1: returnedAt < actualDeparture harus ditolak 400
    const badDate = await agent.post(`/api/surveys/${testSurveyCode}/return-checklist`).send({
      actualDeparture: '2026-12-10T08:00:00.000Z',
      returnedAt: '2026-12-09T08:00:00.000Z',
      scheduleNotes: 'Salah tanggal',
      mainReturns: [],
      supportReturns: [],
    });
    expect(badDate.status).toBe(400);

    // Validasi 2: Alat Utama RUSAK tanpa returnNotes harus ditolak 400
    const badMainNotes = await agent
      .post(`/api/surveys/${testSurveyCode}/return-checklist`)
      .send({
        actualDeparture: '2026-12-10T08:00:00.000Z',
        returnedAt: '2026-12-15T16:00:00.000Z',
        scheduleNotes: 'Perpanjangan 1 hari',
        mainReturns: [
          { mainUnitId: testMainUnit1Id, returnCondition: 'BAIK', returnNotes: '' },
          { mainUnitId: testMainUnit2Id, returnCondition: 'RUSAK', returnNotes: '' },
        ],
        supportReturns: [
          {
            catalogId: testSupportCatId,
            qtyReturnedGood: 3,
            qtyDamagedOrLost: 0,
            returnNotes: '',
          },
        ],
      });
    expect(badMainNotes.status).toBe(400);
    expect(badMainNotes.body.error).toContain('returnNotes');

    // Validasi 3: Alat Pendukung qtyReturnedGood + qtyDamagedOrLost !== qtyBrought harus ditolak 400
    const badSupportMath = await agent
      .post(`/api/surveys/${testSurveyCode}/return-checklist`)
      .send({
        actualDeparture: '2026-12-10T08:00:00.000Z',
        returnedAt: '2026-12-15T16:00:00.000Z',
        scheduleNotes: 'Perpanjangan 1 hari',
        mainReturns: [
          { mainUnitId: testMainUnit1Id, returnCondition: 'BAIK', returnNotes: '' },
          {
            mainUnitId: testMainUnit2Id,
            returnCondition: 'RUSAK',
            returnNotes: 'Konektor kabel sensor longgar terkena angin kencang',
          },
        ],
        supportReturns: [
          {
            catalogId: testSupportCatId,
            qtyReturnedGood: 1,
            qtyDamagedOrLost: 1, // 1 + 1 = 2 !== 3
            returnNotes: 'Hilang 1',
          },
        ],
      });
    expect(badSupportMath.status).toBe(400);
    expect(badSupportMath.body.error).toContain('qtyReturnedGood');

    // Validasi 2b: Alat Utama HILANG tanpa returnNotes harus ditolak 400
    const badLostNotes = await agent
      .post(`/api/surveys/${testSurveyCode}/return-checklist`)
      .send({
        actualDeparture: '2026-12-10T08:00:00.000Z',
        returnedAt: '2026-12-15T16:00:00.000Z',
        scheduleNotes: 'Perpanjangan 1 hari',
        mainReturns: [
          { mainUnitId: testMainUnit1Id, returnCondition: 'HILANG', returnNotes: '' },
          { mainUnitId: testMainUnit2Id, returnCondition: 'BAIK', returnNotes: '' },
        ],
        supportReturns: [
          {
            catalogId: testSupportCatId,
            qtyReturnedGood: 3,
            qtyDamagedOrLost: 0,
            returnNotes: '',
          },
        ],
      });
    expect(badLostNotes.status).toBe(400);
    expect(badLostNotes.body.error).toContain('returnNotes');

    // Submit Ceklis Kembali yang valid:
    // - Unit 1: BAIK
    // - Unit 2: RUSAK (dengan returnNotes)
    // - Alat Pendukung (dibawa 3): 2 Baik + 1 Rusak/Hilang = 3 (dengan returnNotes)
    const validReturn = await agent
      .post(`/api/surveys/${testSurveyCode}/return-checklist`)
      .send({
        actualDeparture: '2026-12-10T08:00:00.000Z',
        returnedAt: '2026-12-15T16:00:00.000Z',
        scheduleNotes: 'Perpanjangan 1 hari karena kalibrasi basah saat hujan lebat.',
        mainReturns: [
          {
            mainUnitId: testMainUnit1Id,
            returnCondition: 'BAIK',
            returnNotes: 'Berfungsi normal dan bersih',
          },
          {
            mainUnitId: testMainUnit2Id,
            returnCondition: 'RUSAK',
            returnNotes: 'Konektor kabel sensor longgar terkena angin kencang',
          },
        ],
        supportReturns: [
          {
            catalogId: testSupportCatId,
            qtyReturnedGood: 2,
            qtyDamagedOrLost: 1,
            returnNotes: '1 mata obeng patah saat membuka baut berkarat',
          },
        ],
      });

    expect(validReturn.status).toBe(200);
    expect(validReturn.body.survey.status).toBe('RETURN_CHECKED');
    expect(validReturn.body.survey.returnedAt).toBeTruthy();
  });

  it('F5.2 — Admin Konfirmasi Pengembalian (prisma.$transaction -> COMPLETED, rekonsiliasi stok & kunci unit RUSAK)', async () => {
    await agent.post('/api/auth/demo-switch').send({ role: 'ADMIN' });

    const confirmRes = await agent
      .post(`/api/admin/surveys/${testSurveyCode}/confirm-return`)
      .send({
        returnAdminNotes:
          'Fisik diterima di gudang. Unit PYR-SOL-01 masuk servis lab, 1 obeng di-write-off.',
      });

    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.survey.status).toBe('COMPLETED');

    // Cek dampak transaksi pada Alat Utama 1 (BAIK -> TERSEDIA)
    const unit1Final = await prisma.mainEquipmentUnit.findUnique({
      where: { id: testMainUnit1Id },
    });
    expect(unit1Final?.condition).toBe('BAIK');
    expect(unit1Final?.availability).toBe('TERSEDIA');

    // Cek dampak transaksi pada Alat Utama 2 (RUSAK -> RUSAK & DALAM_PERBAIKAN)
    const unit2Final = await prisma.mainEquipmentUnit.findUnique({
      where: { id: testMainUnit2Id },
    });
    expect(unit2Final?.condition).toBe('RUSAK');
    expect(unit2Final?.availability).toBe('DALAM_PERBAIKAN');

    // Cek dampak transaksi pada Alat Pendukung:
    // Awal: availableQty = initialSupportAvailableQty
    // Saat berangkat: availableQty -= 3
    // Saat kembali: availableQty += 2 (qtyReturnedGood), totalStock -= 1 (qtyDamagedOrLost)
    const suppFinal = await prisma.supportEquipmentCatalog.findUnique({
      where: { id: testSupportCatId },
    });
    expect(suppFinal?.availableQty).toBe(initialSupportAvailableQty - 3 + 2);
    expect(suppFinal?.totalStock).toBe(initialSupportTotalStock - 1);
  });

  it('F5.3 — Admin CRUD Katalog Master & Pemulihan Unit RUSAK kembali ke BAIK / TERSEDIA', async () => {
    // Pulihkan PYR-SOL-01 yang RUSAK kembali ke BAIK & TERSEDIA
    const recoverRes = await agent.post('/api/admin/catalog/main/PYR-SOL-01/recover').send({});
    expect(recoverRes.status).toBe(200);
    expect(recoverRes.body.mainUnit.condition).toBe('BAIK');
    expect(recoverRes.body.mainUnit.availability).toBe('TERSEDIA');

    // Tambah Alat Utama baru tanpa nomor BMN (menguji aturan BMN opsional/nullable & Divisi/Matra)
    const addMainRes = await agent.post('/api/admin/catalog/main').send({
      equipmentCode: createdCatalogMainCode,
      name: 'Sensor Uji Tekanan Udara Portabel',
      category: 'Sensor',
      division: 'GEOFISIKA',
      matra: 'UDARA',
      bmnNumber: '',
    });
    expect(addMainRes.status).toBe(201);
    expect(addMainRes.body.mainUnit.equipmentCode).toBe(createdCatalogMainCode);
    expect(addMainRes.body.mainUnit.bmnNumber).toBeNull();
    expect(addMainRes.body.mainUnit.division).toBe('GEOFISIKA');
    expect(addMainRes.body.mainUnit.matra).toBe('UDARA');

    // Uji skenario HILANG: User melaporkan unit TEST-SNS-99 HILANG saat kembali -> Admin confirm -> terkunci HILANG
    await agent.post('/api/auth/demo-switch').send({ role: 'USER' });
    const lostSurveyRes = await agent.post('/api/surveys').send({
      title: 'Uji Siklus Unit Hilang',
      division: 'GEOFISIKA',
      matras: ['UDARA'],
      province: 'DKI Jakarta',
      city: 'Kota Jakarta Pusat',
      district: 'Kemayoran',
      locationDetail: 'Area Uji Lapangan',
      latitude: -6.15,
      longitude: 106.84,
      plannedDeparture: '2026-12-20',
      plannedReturn: '2026-12-22',
      leaderName: 'Budi Santoso, S.Tr.Inst',
      leaderNip: '199104102015031004',
    });
    expect(lostSurveyRes.status).toBe(201);
    const lostSurveyCode = lostSurveyRes.body.survey.surveyCode;

    try {
      const pdfBuf = Buffer.from('%PDF-1.4\n%Uji Hilang\n%%EOF\n');
      await agent
        .post(`/api/surveys/${lostSurveyCode}/documents`)
        .field('docType', 'APPROVAL_LETTER')
        .attach('file', pdfBuf, { filename: 'ap.pdf', contentType: 'application/pdf' });
      await agent
        .post(`/api/surveys/${lostSurveyCode}/documents`)
        .field('docType', 'BMN_EXIT_PERMIT')
        .attach('file', pdfBuf, { filename: 'bmn.pdf', contentType: 'application/pdf' });

      await agent.put(`/api/surveys/${lostSurveyCode}/step3`).send({
        mainItems: [
          {
            mainUnitId: addMainRes.body.mainUnit.id,
            preTestStatus: 'LOLOS',
            preTestNotes: 'Normal',
            testedAt: '2026-12-19T10:00:00.000Z',
          },
        ],
        supportItems: [],
      });
      await agent.post(`/api/surveys/${lostSurveyCode}/submit`).send({});

      await agent.post('/api/auth/demo-switch').send({ role: 'ADMIN' });
      await agent
        .patch(`/api/admin/surveys/${lostSurveyCode}/documents/APPROVAL_LETTER/verify`)
        .send({ isVerified: true });
      await agent
        .patch(`/api/admin/surveys/${lostSurveyCode}/documents/BMN_EXIT_PERMIT/verify`)
        .send({ isVerified: true });
      const appLost = await agent.post(`/api/admin/surveys/${lostSurveyCode}/approve`).send({});
      expect(appLost.status).toBe(200);

      await agent.post('/api/auth/demo-switch').send({ role: 'USER' });
      const retLost = await agent.post(`/api/surveys/${lostSurveyCode}/return-checklist`).send({
        actualDeparture: '2026-12-20T08:00:00.000Z',
        returnedAt: '2026-12-22T17:00:00.000Z',
        scheduleNotes: 'Alat terjatuh di jurang saat survei udara',
        mainReturns: [
          {
            mainUnitId: addMainRes.body.mainUnit.id,
            returnCondition: 'HILANG',
            returnNotes: 'Unit hilang terbawa arus saat survei.',
          },
        ],
        supportReturns: [],
      });
      expect(retLost.status).toBe(200);

      await agent.post('/api/auth/demo-switch').send({ role: 'ADMIN' });
      const confLost = await agent
        .post(`/api/admin/surveys/${lostSurveyCode}/confirm-return`)
        .send({});
      expect(confLost.status).toBe(200);

      const lockedUnit = await prisma.mainEquipmentUnit.findUnique({
        where: { id: addMainRes.body.mainUnit.id },
      });
      expect(lockedUnit?.condition).toBe('HILANG');
      expect(lockedUnit?.availability).toBe('HILANG');
    } finally {
      await prisma.survey.deleteMany({ where: { surveyCode: lostSurveyCode } });
    }
  });

  it('F6.1 — Endpoint Antar-Layanan GET /api/public/surveys/:surveyCode/basic & GET /api/public/surveys dengan X-Service-Token untuk Auto-Fill Pasca-Survei', async () => {
    // 1. Tanpa X-Service-Token -> 401
    const noTokenRes = await request(app).get(`/api/public/surveys/${testSurveyCode}/basic`);
    expect(noTokenRes.status).toBe(401);

    // 2. Token salah -> 401
    const badTokenRes = await request(app)
      .get(`/api/public/surveys/${testSurveyCode}/basic`)
      .set('X-Service-Token', 'token-salah');
    expect(badTokenRes.status).toBe(401);

    // 3. Tiket yang masih POSTPONED (SRV-2026-003) -> 422
    const validToken =
      process.env.INTER_SERVICE_TOKEN || 'bmkg-sync-presurvei-to-postsurvei-token-2026';
    const postponedRes = await request(app)
      .get('/api/public/surveys/SRV-2026-003/basic')
      .set('X-Service-Token', validToken);
    expect(postponedRes.status).toBe(422);

    // 4. Tiket yang sudah ON_SURVEY / COMPLETED -> 200 dengan JSON lengkap untuk Auto-Fill Pasca-Survei
    const syncRes = await request(app)
      .get(`/api/public/surveys/${testSurveyCode}/basic`)
      .set('X-Service-Token', validToken);
    expect(syncRes.status).toBe(200);

    expect(syncRes.body.surveyCode).toBe(testSurveyCode);
    expect(syncRes.body.title).toBe('Survei E2E Fase F3-F6 Kalibrasi AWS Bogor');
    expect(syncRes.body.division).toBe('KLIMATOLOGI');
    expect(syncRes.body.matras).toEqual(['DARAT']);
    expect(syncRes.body.province).toBe('Jawa Barat');
    expect(syncRes.body.city).toBe('Kota Bogor');
    expect(syncRes.body.district).toBe('Tanah Sareal');
    expect(syncRes.body.locationDetail).toBe('Stasiun Klimatologi Jawa Barat, Bogor');
    expect(syncRes.body.status).toBe('COMPLETED');
    expect(syncRes.body.actualDeparture).toBeTruthy();
    expect(syncRes.body.returnedAt).toBeTruthy();
    expect(typeof syncRes.body.latitude).toBe('number');
    expect(typeof syncRes.body.longitude).toBe('number');
    expect(Array.isArray(syncRes.body.teamMembers)).toBe(true);
    expect(syncRes.body.teamMembers.length).toBe(2);
    expect(syncRes.body.teamMembers[1].memberNip).toBeNull();
    expect(syncRes.body.teamMembers[1].institution).toBe('IPB University');

    // 5. List endpoint GET /api/public/surveys
    const listRes = await request(app)
      .get('/api/public/surveys')
      .set('X-Service-Token', validToken);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.surveys)).toBe(true);
    expect(
      listRes.body.surveys.some((s: { surveyCode: string }) => s.surveyCode === testSurveyCode)
    ).toBe(true);
  });
});
