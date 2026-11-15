import { Request, Response, NextFunction } from 'express';

export function verifyServiceToken(req: Request, res: Response, next: NextFunction) {
  const token = req.header('X-Service-Token');
  const expectedToken =
    process.env.INTER_SERVICE_TOKEN || 'bmkg-sync-presurvei-to-postsurvei-token-2026';

  if (!token || token !== expectedToken) {
    return res.status(401).json({
      error: 'Unauthorized: Invalid or missing X-Service-Token',
    });
  }

  return next();
}
