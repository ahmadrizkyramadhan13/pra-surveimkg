import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/server/app';

describe('Fase F0 — Server Express & Koneksi Prisma db_presurvei', () => {
  it('GET /api/health mengembalikan status ok beserta jumlah tiket survei hasil seeder', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('db_presurvei');
    expect(res.body.counts).toBeDefined();
    expect(res.body.counts.surveys).toBeGreaterThanOrEqual(4);
    expect(res.body.counts.mainUnits).toBeGreaterThanOrEqual(6);
    expect(res.body.counts.supportCatalog).toBeGreaterThanOrEqual(3);
  });
});
