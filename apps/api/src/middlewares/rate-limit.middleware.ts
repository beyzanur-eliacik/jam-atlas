import type { NextFunction, Request, Response } from 'express';
import { RateLimitError } from '../lib/errors.js';

interface BucketEntry {
  count: number;
  resetAt: number;
}

/**
 * Genel API/yazma uclari icin hafif IP bazli hiz sinirlayici middleware.
 * Basarisiz giris kilitlemesi ise ayrica veritabani tabanli olarak auth.service icinde uygulanir.
 */
export function createIpRateLimiter(params: { maxRequests: number; windowMs: number }) {
  const buckets = new Map<string, BucketEntry>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    if (process.env['NODE_ENV'] === 'test' && req.get('x-enable-rate-limit') !== 'true') {
      next();
      return;
    }

    const now = Date.now();
    const key = req.ip || 'unknown';
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + params.windowMs });
      next();
      return;
    }

    if (existing.count >= params.maxRequests) {
      next(
        new RateLimitError('Çok fazla istek gönderildi, lütfen kısa süre sonra tekrar deneyin.'),
      );
      return;
    }

    existing.count += 1;
    next();
  };
}
