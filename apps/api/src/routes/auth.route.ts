import {
  activateAccountSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { createIpRateLimiter } from '../middlewares/rate-limit.middleware.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const authRouter: ExpressRouter = Router();

const authWriteLimiter = createIpRateLimiter({ maxRequests: 30, windowMs: 15 * 60 * 1000 });

authRouter.get('/csrf', authController.handleGetCsrf);
authRouter.get('/me', authController.handleGetMe);
authRouter.post(
  '/register',
  authWriteLimiter,
  validateBody(registerSchema),
  authController.handleRegister,
);
authRouter.post(
  '/activate',
  authWriteLimiter,
  validateBody(activateAccountSchema),
  authController.handleActivate,
);
authRouter.post('/login', authWriteLimiter, validateBody(loginSchema), authController.handleLogin);
authRouter.post('/logout', authController.handleLogout);
authRouter.post('/logout-all', authController.handleLogoutAll);
authRouter.get('/sessions', authController.handleListSessions);
authRouter.get('/sessions/user/:userId', authController.handleListSessions);
authRouter.delete('/sessions/:sessionId', authController.handleRevokeSession);
authRouter.post(
  '/change-password',
  validateBody(changePasswordSchema),
  authController.handleChangePassword,
);
authRouter.post(
  '/forgot-password',
  authWriteLimiter,
  validateBody(forgotPasswordSchema),
  authController.handleForgotPassword,
);
authRouter.post(
  '/reset-password',
  authWriteLimiter,
  validateBody(resetPasswordSchema),
  authController.handleResetPassword,
);
