import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/server/app';
import { SEED_CREDENTIALS, loginAs } from './helpers/auth';

describe('Autentikasi 1 pintu (/login): RBAC ketat & isolasi sesi 2 tab', () => {
  const login = (who: 'USER' | 'ADMIN', password?: string) =>
    request(app)
      .post('/api/auth/login')
      .send({
        identifier: SEED_CREDENTIALS[who].nip,
        password: password ?? SEED_CREDENTIALS[who].password,
      });

  it('login 1 pintu USER via NIP berhasil dan mengarahkan ke /portal/user tanpa cookie', async () => {
    const res = await login('USER');
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('USER');
    expect(res.body.redirectTo).toBe('/portal/user');
    expect(typeof res.body.token).toBe('string');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('login 1 pintu ADMIN via email berhasil dan mengarahkan ke /portal/admin tanpa cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        identifier: SEED_CREDENTIALS.ADMIN.email,
        password: SEED_CREDENTIALS.ADMIN.password,
      });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.redirectTo).toBe('/portal/admin');
    expect(typeof res.body.token).toBe('string');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('login 1 pintu membaca role asli dari database dan tidak gagal karena header X-Portal berbeda', async () => {
    const adminRes = await request(app)
      .post('/api/auth/login')
      .set('X-Portal', 'user')
      .send({
        identifier: SEED_CREDENTIALS.ADMIN.nip,
        password: SEED_CREDENTIALS.ADMIN.password,
      });
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.user.role).toBe('ADMIN');
    expect(adminRes.body.redirectTo).toBe('/portal/admin');

    const userRes = await request(app)
      .post('/api/auth/login')
      .set('X-Portal', 'admin')
      .send({
        identifier: SEED_CREDENTIALS.USER.nip,
        password: SEED_CREDENTIALS.USER.password,
      });
    expect(userRes.status).toBe(200);
    expect(userRes.body.user.role).toBe('USER');
    expect(userRes.body.redirectTo).toBe('/portal/user');
  });

  it('password salah, password demo lama, dan kredensial kosong ditolak', async () => {
    expect((await login('USER', 'salah')).status).toBe(401);
    expect((await login('ADMIN', 'salah')).status).toBe(401);
    for (const demo of ['password123', 'admin123', 'secret', 'KalibrasiBmkg2025!', 'bmkg2026']) {
      expect((await login('USER', demo)).status).toBe(401);
    }
    expect(
      (await request(app).post('/api/auth/login').send({ identifier: '', password: '' })).status
    ).toBe(400);
  });

  it('endpoint demo-switch dan public sync sudah tidak ada', async () => {
    expect((await request(app).post('/api/auth/demo-switch').send({ role: 'ADMIN' })).status).toBe(404);
    expect(
      (await request(app).get('/api/public/surveys/SRV-2026-001/basic').set('X-Service-Token', 'x')).status
    ).toBe(404);
  });

  it('API tanpa token = 401; USER tidak bisa mengakses /api/admin/* (403)', async () => {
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
