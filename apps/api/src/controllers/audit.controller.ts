import type { NextFunction, Request, Response } from 'express';
import * as auditService from '../services/audit.service.js';

export async function handleListAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.query['eventId'] === 'string' ? req.query['eventId'] : null;
    const limitRaw = typeof req.query['limit'] === 'string' ? Number(req.query['limit']) : 50;
    const limit = Number.isFinite(limitRaw) && limitRaw > 0 && limitRaw <= 200 ? limitRaw : 50;

    const logs = await auditService.listAuditLogsForActor(req.actor, { eventId, limit });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}
