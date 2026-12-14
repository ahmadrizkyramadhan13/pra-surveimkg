import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../prisma';
import { verifyToken } from '../services/authToken';

export interface SessionUser {
  id: number;
  nip: string;
  name: string;
  email: string;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    authUser?: SessionUser;
  }
}

/**
 * Membaca `Authorization: Bearer <token>` (token per-tab dari sessionStorage klien).
 * Header opsional `X-Portal: user | admin` harus cocok dengan portal pada token,
 * sehingga tab User tidak pernah dapat memakai token Admin (dan sebaliknya).
 * Tidak memakai cookie bersama, jadi sesi dua tab terisolasi penuh.
 */
export async function attachAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.header('Authorization') || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return next();

    const payload = verifyToken(match[1]);
    if (!payload) return next();

    const portalHeader = req.header('X-Portal');
    if (portalHeader && portalHeader !== payload.portal) return next();

    const user = await prisma.user.findUnique({ where: { id: payload.uid } });
    if (!user || !user.isActive || user.role !== payload.role) return next();

    req.authUser = {
      id: user.id,
      nip: user.nip,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.authUser) {
    return res.status(401).json({
      error: 'Sesi belum terautentikasi. Silakan login terlebih dahulu.',
    });
  }
  return next();
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      return res.status(401).json({
        error: 'Sesi belum terautentikasi. Silakan login terlebih dahulu.',
      });
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      return res.status(403).json({
        error: `Akses ditolak. Membutuhkan peran: ${allowedRoles.join(' atau ')}.`,
      });
    }
    return next();
  };
}
