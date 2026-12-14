import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/server/app';
import { SEED_CREDENTIALS, loginAs } from './helpers/auth';

describe('Autentikasi: isolasi peran & tab, tanpa demo/sync', () => {
  const login = (portal: string, who: 'USER' | 'ADMIN', password?: string) =>
    request(app)
      .post('/api/auth/login')
      .set('X-Portal', portal)
      .send({ identifier: SEED_CREDENTIALS[who].nip, password: password ?? SEED_CREDENTIALS[who].password });

  it('login USER di portal user berhasil dan mengembalikan token', async () => {
    const res = await login('user', 'USER');
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('USER');
    expect(typeof res.body.token).toBe('string');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('login via email juga diterima', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('X-Portal', 'admin')
      .send({ identifier: SEED_CREDENTIALS.ADMIN.email, password: SEED_CREDENTIALS.ADMIN.password });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
  });

  it('salah peran ditolak: ADMIN di /portal/login & USER di /portal/admin/login', async () => {
    expect((await login('user', 'ADMIN')).status).toBe(403);
    expect((await login('admin', 'USER')).status).toBe(403);
  });

  it('password salah, password demo lama, dan portal tidak valid ditolak', async () => {
    expect((await login('user', 'USER', 'salah')).status).toBe(401);
    for (const demo of ['password123', 'admin123', 'secret', 'KalibrasiBmkg2025!', 'bmkg2026']) {
      expect((await login('user', 'USER', demo)).status).toBe(401);
    }
    expect((await login('lainnya', 'USER')).status).toBe(400);
  });

  it('endpoint demo-switch dan public sync sudah tidak ada', async () => {
    expect((await request(app).post('/api/auth/demo-switch').send({ role: 'ADMIN' })).status).toBe(404);
    expect(
      (await request(app).get('/api/public/surveys/SRV-2026-001/basic').set('X-Service-Token', 'x')).status
    ).toBe(404);
  });

  it('API tanpa token = 401; USER tidak bisa mengakses /api/admin (403)', async () => {
    expect((await request(app).get('/api/dashboard')).status).toBe(401);
    const userAgent = request.agent(app);
    await loginAs(userAgent, 'USER');
    expect((await userAgent.get('/api/dashboard')).status).toBe(200);
    expect((await userAgent.get('/api/admin/surveys/SRV-2026-001/evaluation')).status).toBe(403);
  });

  it('sesi dua tab terisolasi: login Admin tidak menimpa sesi User; token tidak bisa lintas-portal', async () => {
    const tabUser = request.agent(app);
    const tabAdmin = request.agent(app);
    const u = await loginAs(tabUser, 'USER');
    const a = await loginAs(tabAdmin, 'ADMIN');

    const meUser = await tabUser.get('/api/auth/me');
    const meAdmin = await tabAdmin.get('/api/auth/me');
    expect(meUser.body.user.id).toBe(u.user.id);
    expect(meUser.body.user.role).toBe('USER');
    expect(meAdmin.body.user.id).toBe(a.user.id);
    expect(meAdmin.body.user.role).toBe('ADMIN');

    // Token Admin dengan header X-Portal user tidak dianggap login
    const cross = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${a.token}`)
      .set('X-Portal', 'user');
    expect(cross.status).toBe(401);

    // Token dipalsukan ditolak
    const forged = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${u.token.slice(0, -2)}xx`);
    expect(forged.status).toBe(401);
  });
});
