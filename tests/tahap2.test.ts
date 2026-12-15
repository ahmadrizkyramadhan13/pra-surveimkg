import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { loginAs } from './helpers/auth';
import { app } from '../src/server/app';
import { prisma } from '../src/server/prisma';

describe('Tahap 2 — 8 Poin Revisi Konsultasi Pak Najib', () => {
  const userAgent = request.agent(app);
  const adminAgent = request.agent(app);
  let testSurveyCode = '';
  let testMainUnitId: number | null = null;
  let originalUnitState: { condition: 'BAIK' | 'RUSAK' | 'HILANG'; availability: 'TERSEDIA' | 'DIPINJAM' | 'DALAM_PERBAIKAN' | 'HILANG'; lastNotes: string | null } | null = null;

  afterAll(async () => {
    if (testSurveyCode) {
      await prisma.survey.deleteMany({ where: { surveyCode: testSurveyCode } });
    }
    if (testMainUnitId && originalUnitState) {
      await prisma.mainEquipmentUnit.update({
        where: { id: testMainUnitId },
        data: originalUnitState,
      });
    }
  });

  it('T2.1 — Provinsi 38 (Papua Barat Daya), kecamatan & locationDetail opsional, leaderNip opsional, dan >10 personel diterima', async () => {
    await loginAs(userAgent, 'USER');

    // Provinsi tidak valid ditolak
    const badProv = await userAgent.post('/api/surveys').send({
      title: 'Uji Provinsi Invalid',
      division: 'METEOROLOGI',
      matras: ['DARAT'],
      province: 'Provinsi Fiktif',
      city: 'Kota Sorong',
      latitude: -0.876,
      longitude: 131.255,
      plannedDeparture: '2026-12-20',
      plannedReturn: '2026-12-24',
      leaderName: 'Ketua Eksternal',
      leaderNip: null,
      teamMembers: [],
    });
    expect(badProv.status).toBe(400);

    // 12 anggota tim (>10), NIP ketua & anggota opsional, kecamatan & locationDetail kosong
    const members = Array.from({ length: 12 }, (_, idx) => ({
      memberName: `Personel Lapangan ${idx + 1}`,
      memberNip: idx % 2 === 0 ? null : `19950101202001${String(idx + 1).padStart(4, '0')}`,
      institution: idx % 2 === 0 ? 'BRIN' : 'BMKG',
      roleInTeam: 'Anggota Tim',
    }));

    const res = await userAgent.post('/api/surveys').send({
      title: 'Survei Telemetri Papua Barat Daya',
      division: 'METEOROLOGI',
      matras: ['DARAT', 'LAUT'],
      province: 'Papua Barat Daya',
      city: 'Kota Sorong',
      district: '',
      locationDetail: '',
      latitude: -0.87616,
      longitude: 131.25583,
      plannedDeparture: '2026-12-20',
      plannedReturn: '2026-12-24',
      leaderName: 'Ketua Non-NIP',
      leaderNip: null,
      teamMembers: members,
    });

    expect(res.status).toBe(201);
    testSurveyCode = res.body.survey.surveyCode;
    expect(res.body.survey.province).toBe('Papua Barat Daya');
    expect(res.body.survey.city).toBe('Kota Sorong');
    expect(res.body.survey.district).toBeNull();
    expect(res.body.survey.locationName).toBe('Kota Sorong, Papua Barat Daya');
    expect(res.body.survey.leaderNip).toBeNull();
    expect(res.body.survey.teamMembers.length).toBe(12);
    expect(res.body.survey.teamMembers[0].institution).toBe('BRIN');
  });

  it('T2.2 — Filter katalog dinamis per divisi & matra (Geofisika tidak pernah mengembalikan Laut)', async () => {
    const res = await userAgent.get('/api/catalog?division=GEOFISIKA&matras=DARAT,LAUT');
    expect(res.status).toBe(200);
    for (const u of res.body.mainUnits as Array<{ division: string; matra: string }>) {
      expect(u.division).toBe('GEOFISIKA');
      expect(u.matra).not.toBe('LAUT');
    }
  });

  it('T2.3 — Step 3 menyimpan testVoltage Alat Utama & Alat Pendukung default SIAP tanpa uji fungsi; 2 dokumen opsional tidak menghalangi submit', async () => {
    expect(testSurveyCode).toBeTruthy();

    // Cari 1 unit METEOROLOGI DARAT yang TERSEDIA & BAIK
    const unit = await prisma.mainEquipmentUnit.findFirst({
      where: { division: 'METEOROLOGI', availability: 'TERSEDIA', condition: 'BAIK' },
    });
    expect(unit).toBeTruthy();
    testMainUnitId = unit!.id;
    originalUnitState = {
      condition: unit!.condition,
      availability: unit!.availability,
      lastNotes: unit!.lastNotes,
    };

    const support = await prisma.supportEquipmentCatalog.findFirst({
      where: { availableQty: { gte: 1 } },
    });
    expect(support).toBeTruthy();

    const step3Res = await userAgent.put(`/api/surveys/${testSurveyCode}/step3`).send({
      mainItems: [
        {
          mainUnitId: unit!.id,
          preTestStatus: 'LOLOS',
          testedAt: '2026-12-15T09:00:00+07:00',
          testVoltage: '12.6 V / Normal',
          preTestNotes: 'Sensor normal saat uji fungsi',
        },
      ],
      supportItems: [
        {
          supportCatalogId: support!.id,
          qtyBrought: 1,
          // sengaja tanpa preCheckStatus -> server menetapkan SIAP
        },
      ],
    });
    expect(step3Res.status).toBe(200);
    expect(step3Res.body.survey.mainItems[0].testVoltage).toBe('12.6 V / Normal');
    expect(step3Res.body.survey.supportItems[0].preCheckStatus).toBe('SIAP');

    // Submit tanpa 2 dokumen wajib -> ditolak 400
    const submitFail = await userAgent.post(`/api/surveys/${testSurveyCode}/submit`);
    expect(submitFail.status).toBe(400);

    // Unggah hanya 2 dokumen wajib (tanpa 2 dokumen opsional)
    const pdfBuffer = Buffer.from('%PDF-1.4\n%Test\n%%EOF\n');
    for (const docType of ['APPROVAL_LETTER', 'BMN_EXIT_PERMIT']) {
      const up = await userAgent
        .post(`/api/surveys/${testSurveyCode}/documents`)
        .field('docType', docType)
        .attach('file', pdfBuffer, { filename: `${docType}.pdf`, contentType: 'application/pdf' });
      expect(up.status).toBe(200);
    }

    const submitOk = await userAgent.post(`/api/surveys/${testSurveyCode}/submit`);
    expect(submitOk.status).toBe(200);
    expect(submitOk.body.survey.status).toBe('WAITING_ADMIN_VERIFY');
  });

  it('T2.4 — Admin approve tanpa dokumen opsional -> User lapor HILANG (wajib catatan) -> Admin konfirmasi memetakan master HILANG/HILANG', async () => {
    await loginAs(adminAgent, 'ADMIN');

    for (const docType of ['APPROVAL_LETTER', 'BMN_EXIT_PERMIT']) {
      const ver = await adminAgent
        .patch(`/api/admin/surveys/${testSurveyCode}/documents/${docType}/verify`)
        .send({ isVerified: true });
      expect(ver.status).toBe(200);
    }

    const appRes = await adminAgent.post(`/api/admin/surveys/${testSurveyCode}/approve`);
    expect(appRes.status).toBe(200);
    expect(appRes.body.survey.status).toBe('ON_SURVEY');

    const surveyDetail = appRes.body.survey;
    const supportItem = surveyDetail.supportItems[0];

    // User lapor HILANG tanpa returnNotes -> wajib ditolak 400
    const badReturn = await userAgent.post(`/api/surveys/${testSurveyCode}/return-checklist`).send({
      actualDeparture: '2026-12-20',
      returnedAt: '2026-12-24',
      scheduleNotes: 'Kembali sesuai jadwal',
      mainItems: [
        {
          mainUnitId: testMainUnitId,
          returnCondition: 'HILANG',
          returnNotes: '',
        },
      ],
      supportItems: [
        {
          supportCatalogId: supportItem.supportCatalogId,
          qtyReturnedGood: supportItem.qtyBrought,
          qtyDamagedOrLost: 0,
        },
      ],
    });
    expect(badReturn.status).toBe(400);

    // User lapor HILANG dengan returnNotes -> berhasil RETURN_CHECKED
    const okReturn = await userAgent.post(`/api/surveys/${testSurveyCode}/return-checklist`).send({
      actualDeparture: '2026-12-20',
      returnedAt: '2026-12-24',
      scheduleNotes: 'Kembali sesuai jadwal',
      mainItems: [
        {
          mainUnitId: testMainUnitId,
          returnCondition: 'HILANG',
          returnNotes: 'Terbawa arus saat survei pesisir, berita acara terlampir.',
        },
      ],
      supportItems: [
        {
          supportCatalogId: supportItem.supportCatalogId,
          qtyReturnedGood: supportItem.qtyBrought,
          qtyDamagedOrLost: 0,
        },
      ],
    });
    expect(okReturn.status).toBe(200);
    expect(okReturn.body.survey.status).toBe('RETURN_CHECKED');

    // Admin konfirmasi pengembalian -> COMPLETED & master unit menjadi condition=HILANG, availability=HILANG
    const confRes = await adminAgent
      .post(`/api/admin/surveys/${testSurveyCode}/confirm-return`)
      .send({ returnAdminNotes: 'Diterima sesuai laporan tim.' });
    expect(confRes.status).toBe(200);
    expect(confRes.body.survey.status).toBe('COMPLETED');

    const updatedUnit = await prisma.mainEquipmentUnit.findUnique({ where: { id: testMainUnitId! } });
    expect(updatedUnit?.condition).toBe('HILANG');
    expect(updatedUnit?.availability).toBe('HILANG');
  });
});
