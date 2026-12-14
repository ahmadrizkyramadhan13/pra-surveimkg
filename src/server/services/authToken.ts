import crypto from 'crypto';
import { Role } from '@prisma/client';

export type PortalKind = 'user' | 'admin';

export interface TokenPayload {
  uid: number;
  role: Role;
  portal: PortalKind;
  exp: number; // epoch seconds
}

const TOKEN_TTL_SECONDS = 60 * 60 * 12; // 12 jam

function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET belum dikonfigurasi di .env');
  }
  return secret;
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function sign(data: string): string {
  return crypto.createHmac('sha256', getSecret()).update(data).digest('base64url');
}

/**
 * Token sesi per-tab (stateless, HMAC-SHA256). Disimpan klien di `sessionStorage`
 * sehingga login Admin di tab 2 tidak menimpa sesi User di tab 1.
 */
export function issueToken(uid: number, role: Role, portal: PortalKind): string {
  const payload: TokenPayload = {
    uid,
    role,
    portal,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };
  const body = b64url(JSON.stringify(payload));
  return `${body}.${sign(body)}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;

  const expected = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (
      typeof payload.uid !== 'number' ||
      (payload.role !== 'USER' && payload.role !== 'ADMIN') ||
      (payload.portal !== 'user' && payload.portal !== 'admin') ||
      typeof payload.exp !== 'number' ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
