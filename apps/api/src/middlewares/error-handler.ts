import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const isProduction = process.env['NODE_ENV'] === 'production';

  if (err instanceof AppError) {
    if (!err.isOperational) {
      logger.error({ err, path: req.path, method: req.method }, 'Operational olmayan hata');
    }
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined && !isProduction ? { details: err.details } : {}),
        ...(isProduction ? {} : { stack: err.stack }),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Istek verisi dogrulanamadi.',
        details: err.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    });
    return;
  }

  logger.error({ err, path: req.path, method: req.method }, 'Beklenmeyen sunucu hatasi');

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'Beklenmeyen bir sunucu hatasi olustu.',
      ...(isProduction || !(err instanceof Error) ? {} : { stack: err.stack }),
    },
  });
}
