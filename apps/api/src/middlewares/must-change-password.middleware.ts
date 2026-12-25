import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError } from '../lib/errors.js';

const ALLOWED_WHEN_MUST_CHANGE = new Set([
  'GET /api/auth/me',
  'GET /api/auth/csrf',
  'POST /api/auth/change-password',
  'POST /api/auth/logout',
]);

/**
 * Ilk giriste gecici sifreyle giris yapan veya sifresini degistirmesi zorunlu olan
 * kullaniciyi yalnizca sifre degistirme ve cikis uclarina sinirlar.
 */
export function mustChangePasswordGate(req: Request, _res: Response, next: NextFunction): void {
  if (!req.actor || !req.actor.mustChangePassword) {
    next();
    return;
  }

  const routeKey = `${req.method.toUpperCase()} ${req.baseUrl}${req.path}`.replace(/\/+$/, '');
  if (ALLOWED_WHEN_MUST_CHANGE.has(routeKey)) {
    next();
    return;
  }

  next(new ForbiddenError('Devam etmeden önce geçici parolanızı değiştirmeniz gerekmektedir.'));
}
