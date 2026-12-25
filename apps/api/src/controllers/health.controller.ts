import type { NextFunction, Request, Response } from 'express';
import { getHealthStatus } from '../services/health.service.js';

export async function handleHealthCheck(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = await getHealthStatus();
    const httpStatus = payload.status === 'ok' ? 200 : 503;
    res.status(httpStatus).json(payload);
  } catch (err) {
    next(err);
  }
}
