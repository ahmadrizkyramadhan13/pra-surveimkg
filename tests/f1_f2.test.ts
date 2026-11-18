import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import path from 'path';
import { app } from '../src/server/app';
import { prisma } from '../src/server/prisma';

describe('Fase F1 & F2 — Autentikasi, Dashboard, Cetak A4, Langkah 1 Lokasi & Langkah 2 Upload 2 Surat', () => {
  const agent = request.agent(app);
  let createdSurveyCode = '';

  afterAll(async () => {
    if (createdSurveyCode) {
      await prisma.survey.deleteMany({
        where: {
          surveyCode: createdSurveyCode,
        },
      });
    }
  });

  it('F1.1 — Login menggunakan NIP USER (Budi Santoso - 199104102015031004) berhasil dan menyimpan sesi', async () => {
    const res = await agent.post('/api/auth/login').send({
      identifier: '199104102015031004',
      password: 'KalibrasiBmkg2025!',
    });

    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.nip).toBe('199104102015031004');
    expect(res.body.user.role).toBe('USER');
    expect(res.body.user.name).toContain('Budi Santoso');
  });

  it('F1.2 — Quick Demo Switcher berpindah instan ke ADMIN (Ahmad Rizky Ramadhan) dan kembali ke USER', async () => {
    const switchAdmin = await agent.post('/api/auth/demo-switch').send({
      role: 'ADMIN',
    });
    expect(switchAdmin.status).toBe(200);
    expect(switchAdmin.body.user.role).toBe('ADMIN');
    expect(switchAdmin.body.user.nip).toBe('199905222026031001');

    const switchUser = await agent.post('/api/auth/demo-switch').send({
      role: 'USER',
    });
    expect(switchUser.status).toBe(200);
    expect(switchUser.body.user.role).toBe('USER');
    expect(switchUser.body.user.nip).toBe('199104102015031004');
  });

  it('F1.3 — GET /api/dashboard mengembalikan 4 KPI dinamis dan 4 tiket survei (SRV-2026-001 s/d SRV-2026-004)', async () => {
    const res = await agent.get('/api/dashboard');

    expect(res.status).toBe(200);
    expect(res.body.kpi).toBeDefined();
    expect(typeof res.body.kpi.draftAndPostponed).toBe('number');
    expect(typeof res.body.kpi.waitingAdminVerify).toBe('number');
    expect(typeof res.body.kpi.onSurvey).toBe('number');
    expect(typeof res.body.kpi.returnedAndCompleted).toBe('number');

    expect(Array.isArray(res.body.surveys)).toBe(true);
    const codes = res.body.surveys.map((s: { surveyCode: string }) => s.surveyCode);
    expect(codes).toContain('SRV-2026-001');
    expect(codes).toContain('SRV-2026-002');
    expect(codes).toContain('SRV-2026-003');
    expect(codes).toContain('SRV-2026-004');
  });

  it('F1.4 — GET /api/surveys/SRV-2026-001 menyediakan data lengkap untuk Cetak Ceklis Keberangkatan A4', async () => {
    const res = await agent.get('/api/surveys/SRV-2026-001');

    expect(res.status).toBe(200);
    const survey = res.body.survey;
    expect(survey.surveyCode).toBe('SRV-2026-001');
    expect(survey.mainItems.length).toBeGreaterThanOrEqual(2);
    expect(survey.supportItems.length).toBeGreaterThanOrEqual(2);
    expect(survey.documents.length).toBe(4);

    // Pastikan aturan BMN opsional (nullable) & equipmentCode wajib terpenuhi
    const codes = survey.mainItems.map((m: { mainUnit: { equipmentCode: string } }) => m.mainUnit.equipmentCode);
    expect(codes).toContain('CAL-TH-01');
    expect(codes).toContain('BAR-02-DIG');
  });

  it('F2.1 — GET /api/stations dan GET /api/surveys/next-code berfungsi untuk Form Survei Langkah 1', async () => {
    const stRes = await agent.get('/api/stations');
    expect(stRes.status).toBe(200);
    expect(stRes.body.stations.length).toBeGreaterThanOrEqual(4);

    const codeRes = await agent.get('/api/surveys/next-code');
    expect(codeRes.status).toBe(200);
    expect(codeRes.body.surveyCode).toMatch(/^SRV-\d{4}-\d{3}$/);
  });

  it('F2.2 — POST /api/surveys menolak jika tanggal rencana kembali <= rencana berangkat', async () => {
    const res = await agent.post('/api/surveys').send({
      title: 'Uji Validasi Tanggal Survei',
      locationName: 'Pos Uji Validasi Tanggal',
      latitude: -6.2,
      longitude: 106.8,
      plannedDeparture: '2026-12-10',
      plannedReturn: '2026-12-05',
      leaderName: 'Budi Santoso, S.Tr.Inst',
      leaderNip: '199104102015031004',
      teamMembers: [],
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('plannedReturn');
  });

  it('F2.3 — POST /api/surveys menolak GEOFISIKA + LAUT, dan berhasil menyimpan Langkah 1 (Divisi, Matra, Wilayah, NIP opsional & Instansi)', async () => {
    const badGeo = await agent.post('/api/surveys').send({
      title: 'Uji Validasi Geofisika Matra Laut',
      division: 'GEOFISIKA',
      matras: ['DARAT', 'LAUT'],
      province: 'Jawa Barat',
      city: 'Kota Bogor',
      district: 'Tanah Sareal',
      locationDetail: 'Pos Geofisika',
      latitude: -6.7,
      longitude: 106.9,
      plannedDeparture: '2026-12-01',
      plannedReturn: '2026-12-05',
      leaderName: 'Budi Santoso, S.Tr.Inst',
      leaderNip: '199104102015031004',
      teamMembers: [],
    });
    expect(badGeo.status).toBe(400);

    const res = await agent.post('/api/surveys').send({
      title: 'Kalibrasi & Pemeliharaan Pos Hujan Otomatis Puncak Bogor',
      division: 'GEOFISIKA',
      matras: ['DARAT', 'UDARA'],
      province: 'Jawa Barat',
      city: 'Kabupaten Bogor',
      district: 'Cisarua',
      locationDetail: 'Pos Hujan Otomatis Puncak Bogor',
      stationCode: 'ST-KLI-BGR-04',
      latitude: -6.702415,
      longitude: 106.995312,
      plannedDeparture: '2026-12-01',
      plannedReturn: '2026-12-05',
      leaderName: 'Budi Santoso, S.Tr.Inst',
      leaderNip: '199104102015031004',
      teamMembers: [
        {
          memberName: 'Hendra Wijaya, S.T.',
          memberNip: '199408172019021003',
          institution: 'BMKG',
        },
        {
          memberName: 'Siti Rahmawati',
          memberNip: null,
          institution: 'ITB',
          roleInTeam: 'Peneliti Eksternal',
        },
      ],
    });

    expect(res.status).toBe(201);
    expect(res.body.survey).toBeDefined();
    createdSurveyCode = res.body.survey.surveyCode;
    expect(res.body.survey.status).toBe('DRAFT');
    expect(res.body.survey.division).toBe('GEOFISIKA');
    expect(res.body.survey.province).toBe('Jawa Barat');
    expect(res.body.survey.city).toBe('Kabupaten Bogor');
    expect(res.body.survey.district).toBe('Cisarua');
    expect(res.body.survey.teamMembers.length).toBe(2);
    expect(res.body.survey.teamMembers[1].memberNip).toBeNull();
    expect(res.body.survey.teamMembers[1].institution).toBe('ITB');
    expect(res.body.survey.documents.length).toBe(4);
  });

  it('F2.4 — POST /api/surveys/:code/documents mengunggah 2 surat wajib + 1 opsional dan otomatis mencentang isUploaded = true', async () => {
    expect(createdSurveyCode).toBeTruthy();

    const pdfBuffer = Buffer.from('%PDF-1.4\n%Dokumen Uji Persetujuan & BMN BMKG\n%%EOF\n');

    // Upload Dokumen 1: APPROVAL_LETTER
    const up1 = await agent
      .post(`/api/surveys/${createdSurveyCode}/documents`)
      .field('docType', 'APPROVAL_LETTER')
      .field('documentNumber', 'DL.01.02/088/KB/XI/2026')
      .attach('file', pdfBuffer, {
        filename: 'surat_persetujuan_uji.pdf',
        contentType: 'application/pdf',
      });

    expect(up1.status).toBe(200);
    expect(up1.body.document.docType).toBe('APPROVAL_LETTER');
    expect(up1.body.document.isUploaded).toBe(true);
    expect(up1.body.document.isVerified).toBe(false);

    // Upload Dokumen 2: BMN_EXIT_PERMIT
    const up2 = await agent
      .post(`/api/surveys/${createdSurveyCode}/documents`)
      .field('docType', 'BMN_EXIT_PERMIT')
      .field('documentNumber', 'PL.03.01/142/KBMN/XI/2026')
      .attach('file', pdfBuffer, {
        filename: 'surat_izin_bmn_uji.pdf',
        contentType: 'application/pdf',
      });

    expect(up2.status).toBe(200);
    expect(up2.body.document.docType).toBe('BMN_EXIT_PERMIT');
    expect(up2.body.document.isUploaded).toBe(true);
    expect(up2.body.document.isVerified).toBe(false);

    // Upload Dokumen 3 (Opsional): REQUEST_LETTER
    const up3 = await agent
      .post(`/api/surveys/${createdSurveyCode}/documents`)
      .field('docType', 'REQUEST_LETTER')
      .field('documentNumber', 'REQ/ITB/XI/2026')
      .attach('file', pdfBuffer, {
        filename: 'surat_permintaan_uji.pdf',
        contentType: 'application/pdf',
      });

    expect(up3.status).toBe(200);
    expect(up3.body.document.docType).toBe('REQUEST_LETTER');
    expect(up3.body.document.isUploaded).toBe(true);
    expect(up3.body.survey.documents.length).toBe(4);
  });
});
