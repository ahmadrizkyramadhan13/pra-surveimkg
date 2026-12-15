import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma';
import { recordAuditLog } from '../services/auditService';
import { issueToken, PortalKind } from '../services/authToken';

/**
 * POST /api/auth/login
 * Body: { identifier | email | nip, password }
 * Login 1 pintu: peran (`USER` atau `ADMIN`) dibaca langsung dari tabel `User` di `db_survei`.
 * Mengembalikan token HMAC Bearer per-tab (disimpan klien di sessionStorage) dan `redirectTo`;
 * tidak ada cookie bersama agar 2 tab dapat aktif secara simultan tanpa saling menimpa.
 */
export async function login(req: Request, res: Response) {
  try {
    const { identifier, email, nip, password } = req.body as {
      identifier?: string;
      email?: string;
      nip?: string;
      password?: string;
    };

    const rawId = String(identifier || email || nip || '').trim();
    if (!rawId || !password) {
      return res.status(400).json({
        error: 'NIP/Email dan kata sandi wajib diisi.',
      });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ nip: rawId }, { email: rawId }],
      },
    });

    const passwordOk = user
      ? await bcrypt.compare(String(password), user.passwordHash).catch(() => false)
      : false;

    if (!user || !user.isActive || !passwordOk) {
      return res.status(401).json({
        error: 'NIP/Email atau kata sandi tidak sesuai.',
      });
    }

    const portal: PortalKind = user.role === 'ADMIN' ? 'admin' : 'user';
    const redirectTo = user.role === 'ADMIN' ? '/portal/admin' : '/portal/user';

    const sessionUser = {
      id: user.id,
      nip: user.nip,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    await recordAuditLog({
      actorId: user.id,
      action: 'AUTH_LOGIN',
      entity: 'User',
      entityId: user.id,
      afterJson: { nip: user.nip, role: user.role, portal },
      ipAddress: req.ip,
    });

    return res.status(200).json({
      message: 'Login berhasil.',
      user: sessionUser,
      token: issueToken(user.id, user.role, portal),
      redirectTo,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memproses login.',
    });
  }
}

export async function me(req: Request, res: Response) {
  return res.status(200).json({ user: req.authUser ?? null });
}

export async function logout(_req: Request, res: Response) {
  // Token bersifat stateless; klien menghapus token dari sessionStorage tab terkait.
  return res.status(200).json({ message: 'Berhasil keluar dari sistem.' });
}
