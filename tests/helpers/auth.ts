import type { Test } from 'supertest';
import request from 'supertest';
import { app } from '../../src/server/app';

export const SEED_CREDENTIALS = {
  USER: { nip: '199104102015031004', email: 'budi.santoso@bmkg.go.id', password: 'User@Bmkg2026' },
  ADMIN: { nip: '199905222026031001', email: 'ahmad.rizky@bmkg.go.id', password: 'Admin@Bmkg2026' },
} as const;

type AgentLike = { set: (k: string, v: string) => unknown };

/** Login nyata ke portal sesuai role, lalu pasang token Bearer + X-Portal sebagai header default agent. */
export async function loginAs(agent: AgentLike, role: 'USER' | 'ADMIN') {
  const portal = role === 'ADMIN' ? 'admin' : 'user';
  const cred = SEED_CREDENTIALS[role];
  const res = await request(app)
    .post('/api/auth/login')
    .set('X-Portal', portal)
    .send({ identifier: cred.nip, password: cred.password });
  if (res.status !== 200 || !res.body.token) {
    throw new Error(`Login ${role} gagal: ${res.status} ${JSON.stringify(res.body)}`);
  }
  agent.set('Authorization', `Bearer ${res.body.token}`);
  agent.set('X-Portal', portal);
  return res.body as { token: string; user: { id: number; role: string; nip: string; name: string } };
}

export type { Test };
