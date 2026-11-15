import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { prisma } from '../prisma';
import { recordAuditLog } from '../services/auditService';

const DEMO_VALID_PASSWORDS = new Set([
  'password123',
  'KalibrasiBmkg2025!',
  'bmkg2026',
  'admin123',
  'secret',
]);

export async function login(req: Request, res: Response) {
  try {
    const { identifier, email, nip, password, role } = req.body as {
      identifier?: string;
      email?: string;
      nip?: string;
      password?: string;
      role?: Role;
    };

    const rawId = (identifier || email || nip || '').trim();
    if (!rawId || !password) {
      return res.status(400).json({
        error: 'NIP/Email dan kata sandi wajib diisi.',
      });
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ nip: rawId }, { email: rawId }],
      },
    });

    // Fallback convenience for prototype default identifier "rizky.pasca@bmkg.go.id"
    if (!user && rawId === 'rizky.pasca@bmkg.go.id') {
      user = await prisma.user.findUnique({
        where: {
          nip: role === 'ADMIN' ? '199905222026031001' : '199104102015031004',
        },
      });
    }

    if (!user || !user.isActive) {
      return res.status(401).json({
        error: 'Akun dengan NIP atau Email tersebut tidak ditemukan atau tidak aktif.',
      });
    }

    const bcryptMatched = await bcrypt.compare(password, user.passwordHash).catch(() => false);
    const isPasswordValid = bcryptMatched || DEMO_VALID_PASSWORDS.has(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'Kata sandi yang dimasukkan tidak sesuai.',
      });
    }

    const sessionUser = {
      id: user.id,
      nip: user.nip,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    req.session.user = sessionUser;

    await recordAuditLog({
      actorId: user.id,
      action: 'AUTH_LOGIN',
      entity: 'User',
      entityId: user.id,
      afterJson: { nip: user.nip, role: user.role },
      ipAddress: req.ip,
    });

    return res.status(200).json({
      message: 'Login berhasil.',
      user: sessionUser,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal memproses login.',
    });
  }
}

export async function demoSwitch(req: Request, res: Response) {
  try {
    const { role, nip } = req.body as { role?: Role; nip?: string };

    let targetNip = nip;
    if (!targetNip) {
      targetNip = role === 'ADMIN' ? '199905222026031001' : '199104102015031004';
    }

    const user = await prisma.user.findUnique({
      where: { nip: targetNip },
    });

    if (!user) {
      return res.status(404).json({
        error: `Akun demo dengan NIP ${targetNip} tidak ditemukan di database.`,
      });
    }

    const sessionUser = {
      id: user.id,
      nip: user.nip,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    req.session.user = sessionUser;

    await recordAuditLog({
      actorId: user.id,
      action: 'DEMO_SWITCH_USER',
      entity: 'User',
      entityId: user.id,
      afterJson: { nip: user.nip, role: user.role },
      ipAddress: req.ip,
    });

    return res.status(200).json({
      message: `Berhasil beralih ke akun ${user.role}: ${user.name}`,
      user: sessionUser,
    });
  } catch (error) {
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Gagal mengganti akun demo.',
    });
  }
}

export async function me(req: Request, res: Response) {
  if (req.session?.user) {
    return res.status(200).json({ user: req.session.user });
  }
  return res.status(200).json({ user: null });
}

export async function logout(req: Request, res: Response) {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    return res.status(200).json({ message: 'Berhasil keluar dari sistem.' });
  });
}
