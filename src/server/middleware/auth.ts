import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';

export interface SessionUser {
  id: number;
  nip: string;
  name: string;
  email: string;
  role: Role;
}

declare module 'express-session' {
  interface SessionData {
    user?: SessionUser;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      error: 'Sesi belum terautentikasi. Silakan login terlebih dahulu.',
    });
  }
  return next();
}

export function requireRole(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        error: 'Sesi belum terautentikasi. Silakan login terlebih dahulu.',
      });
    }
    if (!allowedRoles.includes(req.session.user.role)) {
      return res.status(403).json({
        error: `Akses ditolak. Membutuhkan peran: ${allowedRoles.join(' atau ')}.`,
      });
    }
    return next();
  };
}
