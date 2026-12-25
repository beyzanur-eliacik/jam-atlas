import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { generateOpaqueToken } from '../lib/tokens.js';
import * as authService from '../services/auth.service.js';

export const SESSION_COOKIE_NAME = 'jam_atlas_session';
export const CSRF_BIND_COOKIE_NAME = 'jam_atlas_csrf_bind';

export async function sessionMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const env = getEnv();
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const rawToken = cookies[SESSION_COOKIE_NAME];
    let csrfBind = cookies[CSRF_BIND_COOKIE_NAME];

    req.actor = null;
    req.actorFullName = null;
    req.sessionId = null;
    req.rawSessionToken = null;

    if (rawToken) {
      const resolved = await authService.resolveSession(rawToken);
      if (resolved) {
        req.actor = resolved.actor;
        req.actorFullName = resolved.fullName;
        req.sessionId = resolved.sessionId;
        req.rawSessionToken = rawToken;
      } else {
        // Gecersiz veya iptal edilmis oturum cerezini temizle
        res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      }
    }

    const fullPath = `${req.baseUrl}${req.path}`.replace(/\/+$/, '');
    if (!req.sessionId && !csrfBind && fullPath === '/api/auth/csrf') {
      csrfBind = generateOpaqueToken(16);
      res.cookie(CSRF_BIND_COOKIE_NAME, csrfBind, {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.NODE_ENV === 'production',
        path: '/',
        maxAge: 24 * 3600 * 1000,
      });
    }

    req.csrfBindingKey = req.sessionId ?? csrfBind ?? null;
    next();
  } catch (err) {
    next(err);
  }
}
