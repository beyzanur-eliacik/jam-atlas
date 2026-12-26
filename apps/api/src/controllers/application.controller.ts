import type { NextFunction, Request, Response } from 'express';
import {
  decideApplicationSchema,
  listApplicationsQuerySchema,
  replaceSelectionCriteriaSchema,
  respondApplicationSchema,
  submitApplicationBaseSchema,
  updateSelectionSettingsSchema,
  updateTrackedApplicationSchema,
  upsertReviewSchema,
} from '@jam-atlas/shared';
import { ValidationError } from '../lib/errors.js';
import * as applicationService from '../services/application.service.js';
import * as evaluationService from '../services/evaluation.service.js';
import * as selectionService from '../services/selection.service.js';

function getMeta(req: Request) {
  return {
    ipAddress: req.ip || 'unknown',
    userAgent: req.get('user-agent') ?? null,
  };
}

function paramStr(req: Request, name: string): string {
  const val = req.params[name];
  if (typeof val !== 'string' || !val) {
    throw new ValidationError(`${name} parametresi zorunludur.`);
  }
  return val;
}

function parseZod<T>(
  schema: {
    safeParse: (d: unknown) => {
      success: boolean;
      data?: T;
      error?: { issues: Array<{ path: PropertyKey[]; message: string }> };
    };
  },
  raw: unknown,
): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success || !parsed.data) {
    const details = parsed.error?.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    throw new ValidationError(details?.[0]?.message ?? 'Geçersiz istek verisi.', details);
  }
  return parsed.data;
}

export async function handleGetPublicFormConfig(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const slug = paramStr(req, 'slug');
    const result = await applicationService.getPublicApplicationFormConfig(slug);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleSubmitPublicApplication(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const slug = paramStr(req, 'slug');
    const input = parseZod(submitApplicationBaseSchema, req.body);
    const file = req.file
      ? {
          buffer: req.file.buffer,
          mimetype: req.file.mimetype,
          originalname: req.file.originalname,
        }
      : undefined;

    const result = await applicationService.submitPublicApplication(
      slug,
      input,
      file,
      getMeta(req),
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleGetTrackedApplication(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = typeof req.query['token'] === 'string' ? req.query['token'] : '';
    const application = await applicationService.getTrackedApplication(token);
    res.json({ application });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateTrackedApplication(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = parseZod(updateTrackedApplicationSchema, req.body);
    const file = req.file
      ? {
          buffer: req.file.buffer,
          mimetype: req.file.mimetype,
          originalname: req.file.originalname,
        }
      : undefined;

    const application = await applicationService.updateTrackedApplication(
      input,
      file,
      getMeta(req),
    );
    res.json({ application });
  } catch (err) {
    next(err);
  }
}

export async function handleListMyApplications(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const applications = await applicationService.listMyApplications(req.actor);
    res.json({ applications });
  } catch (err) {
    next(err);
  }
}

export async function handleGetSelectionConfig(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = paramStr(req, 'eventId');
    const config = await evaluationService.getSelectionConfig(req.actor, eventId);
    res.json(config);
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateSelectionSettings(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = paramStr(req, 'eventId');
    const input = parseZod(updateSelectionSettingsSchema, req.body);
    const settings = await evaluationService.updateSelectionSettings(
      req.actor,
      eventId,
      input,
      getMeta(req),
    );
    res.json({ settings });
  } catch (err) {
    next(err);
  }
}

export async function handleReplaceSelectionCriteria(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = paramStr(req, 'eventId');
    const input = parseZod(replaceSelectionCriteriaSchema, req.body);
    const criteria = await evaluationService.replaceSelectionCriteria(
      req.actor,
      eventId,
      input,
      getMeta(req),
    );
    res.json({ criteria });
  } catch (err) {
    next(err);
  }
}

export async function handleListEventApplications(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = paramStr(req, 'eventId');
    const query = parseZod(listApplicationsQuerySchema, req.query);
    const data = await evaluationService.listEventApplicationsForOrganizer(
      req.actor,
      eventId,
      query,
    );
    res.json(data);
  } catch (err) {
    next(err);
  }
}

export async function handleGetApplicationDetail(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const applicationId = paramStr(req, 'applicationId');
    const application = await evaluationService.getApplicationDetail(req.actor, applicationId);
    res.json({ application });
  } catch (err) {
    next(err);
  }
}

export async function handleGetTranscriptUrl(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const applicationId = paramStr(req, 'applicationId');
    const result = await applicationService.getTranscriptDownloadUrl(
      req.actor,
      applicationId,
      getMeta(req),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleRefreshGithubCache(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const applicationId = paramStr(req, 'applicationId');
    const force = req.query['force'] === 'true';
    const result = await evaluationService.refreshApplicantGithubCache(req.actor, applicationId, {
      force,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleUpsertMyReview(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const applicationId = paramStr(req, 'applicationId');
    const input = parseZod(upsertReviewSchema, req.body);
    const result = await evaluationService.upsertMyReview(
      req.actor,
      applicationId,
      input,
      getMeta(req),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleDecideApplication(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const applicationId = paramStr(req, 'applicationId');
    const input = parseZod(decideApplicationSchema, req.body);
    const result = await selectionService.decideApplication(
      req.actor,
      applicationId,
      input,
      getMeta(req),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleRespondToOffer(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const applicationId = paramStr(req, 'applicationId');
    const input = parseZod(respondApplicationSchema, req.body);
    const result = await selectionService.respondToOffer(
      req.actor,
      applicationId,
      input,
      getMeta(req),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function handleProcessOverdueInvitations(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = paramStr(req, 'eventId');
    const result = await selectionService.expireOverdueInvitationsAndBackfill(
      req.actor,
      eventId,
      getMeta(req),
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}
