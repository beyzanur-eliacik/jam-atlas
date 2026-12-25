import type {
  ActivateAccountInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@jam-atlas/shared';
import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { UnauthorizedError, ValidationError } from '../lib/errors.js';
import { createCsrfToken } from '../lib/tokens.js';
import { SESSION_COOKIE_NAME } from '../middlewares/session.middleware.js';
import * as authService from '../services/auth.service.js';
import * as userService from '../services/user.service.js';

function getRequestMeta(req: Request): authService.RequestMeta {
  return {
    ipAddress: req.ip || 'unknown',
    userAgent: req.get('user-agent') ?? null,
  };
}

function setSessionCookie(res: Response, rawToken: string, expiresAt: Date): void {
  const env = getEnv();
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export function handleGetCsrf(req: Request, res: Response): void {
  const env = getEnv();
  const bindingKey = req.csrfBindingKey;
  if (!bindingKey) {
    throw new UnauthorizedError('CSRF baglami olusturulamadi.');
  }
  const csrfToken = createCsrfToken(bindingKey, env.CSRF_SECRET);
  res.json({ csrfToken });
}

export async function handleGetMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.actor) {
      res.json({ user: null });
      return;
    }
    const user = await userService.getUserProfile(req.actor, req.actor.userId);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function handleRegister(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.registerUser(req.body as RegisterInput, getRequestMeta(req));
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleActivate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.activateAccount(
      req.body as ActivateAccountInput,
      getRequestMeta(req),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const env = getEnv();
    const result = await authService.login(req.body as LoginInput, getRequestMeta(req));
    setSessionCookie(res, result.rawSessionToken, result.expiresAt);
    const csrfToken = createCsrfToken(result.sessionId, env.CSRF_SECRET);
    res.json({ user: result.user, csrfToken });
  } catch (err) {
    next(err);
  }
}

export async function handleLogout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await authService.logout(req.rawSessionToken ?? undefined, req.actor, getRequestMeta(req));
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json({ message: 'Oturum kapatıldı.' });
  } catch (err) {
    next(err);
  }
}

export async function handleLogoutAll(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.logoutAllSessions(req.actor, getRequestMeta(req));
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleListSessions(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const paramUserId = typeof req.params['userId'] === 'string' ? req.params['userId'] : undefined;
    const targetUserId = paramUserId ?? req.actor?.userId;
    if (!targetUserId) {
      throw new UnauthorizedError('Kimlik doğrulaması gerekiyor.');
    }
    const sessions = await authService.listUserSessions(req.actor, targetUserId);
    res.json({ sessions, currentSessionId: req.sessionId });
  } catch (err) {
    next(err);
  }
}

export async function handleRevokeSession(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sessionId = typeof req.params['sessionId'] === 'string' ? req.params['sessionId'] : '';
    if (!sessionId) {
      throw new ValidationError('Oturum ID zorunludur.');
    }
    await authService.revokeSessionById(req.actor, sessionId, getRequestMeta(req));
    if (sessionId === req.sessionId) {
      res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    }
    res.json({ message: 'Oturum iptal edildi.' });
  } catch (err) {
    next(err);
  }
}

export async function handleChangePassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const env = getEnv();
    const result = await authService.changePassword(
      req.actor,
      req.body as ChangePasswordInput,
      getRequestMeta(req),
    );
    setSessionCookie(res, result.rawSessionToken, result.expiresAt);
    const csrfToken = createCsrfToken(result.sessionId, env.CSRF_SECRET);
    res.json({
      message: 'Parolanız güncellendi ve önceki oturumlar iptal edildi.',
      user: result.user,
      csrfToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function handleForgotPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as ForgotPasswordInput;
    const result = await authService.requestPasswordReset(body.email, getRequestMeta(req));
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleResetPassword(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await authService.resetPassword(
      req.body as ResetPasswordInput,
      getRequestMeta(req),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
