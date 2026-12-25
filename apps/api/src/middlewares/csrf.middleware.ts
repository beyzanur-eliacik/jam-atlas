import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { ForbiddenError } from '../lib/errors.js';
import { verifyCsrfToken } from '../lib/tokens.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function extractOrigin(urlValue: string): string | null {
  try {
    return new URL(urlValue).origin;
  } catch {
    return null;
  }
}

export function csrfMiddleware(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const env = getEnv();
  const allowedOrigin = extractOrigin(env.APP_ORIGIN);
  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');

  if (originHeader) {
    if (originHeader !== allowedOrigin) {
      next(new ForbiddenError('Geçersiz istek kaynağı (Origin).'));
      return;
    }
  } else if (refererHeader) {
    if (extractOrigin(refererHeader) !== allowedOrigin) {
      next(new ForbiddenError('Geçersiz istek kaynağı (Referer).'));
      return;
    }
  }

  const csrfToken = req.get('x-csrf-token');
  const bindingKey = req.csrfBindingKey;

  if (!csrfToken || !bindingKey || !verifyCsrfToken(csrfToken, bindingKey, env.CSRF_SECRET)) {
    next(new ForbiddenError('Geçersiz veya eksik CSRF doğrulaması.'));
    return;
  }

  next();
}
