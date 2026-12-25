import type { UpsertEmailTemplateInput } from '@jam-atlas/shared';
import type { NextFunction, Request, Response } from 'express';
import * as templateService from '../services/email-template.service.js';

export async function handleListEmailTemplates(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.query['eventId'] === 'string' ? req.query['eventId'] : null;
    const templates = await templateService.listEmailTemplates(req.actor, eventId);
    res.json({ templates });
  } catch (err) {
    next(err);
  }
}

export async function handleUpsertEmailTemplate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const template = await templateService.upsertEmailTemplate(
      req.actor,
      req.body as UpsertEmailTemplateInput,
      {
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') ?? null,
      },
    );
    res.json({ template });
  } catch (err) {
    next(err);
  }
}
