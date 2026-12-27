import type {
  CloneEventInput,
  CreateEventInput,
  CreateThemeSnapshotInput,
  UpdateEventInput,
  UpsertFaqInput,
  UpsertScheduleItemInput,
} from '@jam-atlas/shared';
import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../lib/errors.js';
import * as eventService from '../services/event.service.js';
import * as themeService from '../services/theme.service.js';

function getMeta(req: Request) {
  return {
    ipAddress: req.ip || 'unknown',
    userAgent: req.get('user-agent') ?? null,
  };
}

function getParam(req: Request, key: string, message: string): string {
  const val = req.params[key];
  if (typeof val !== 'string' || !val) {
    throw new ValidationError(message);
  }
  return val;
}

export async function handleListPublicEvents(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const yearParam = typeof req.query['year'] === 'string' ? Number(req.query['year']) : undefined;
    const year = yearParam && Number.isInteger(yearParam) ? yearParam : undefined;
    const events = await eventService.listPublicEvents(req.actor, year);
    res.setHeader('Vary', 'Cookie');
    if (!req.actor) {
      res.setHeader(
        'Cache-Control',
        'public, max-age=30, s-maxage=120, stale-while-revalidate=600',
      );
    } else {
      res.setHeader('Cache-Control', 'private, no-store');
    }
    res.json({ events });
  } catch (err) {
    next(err);
  }
}

export async function handleGetEventBySlug(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const slug = getParam(req, 'slug', 'Etkinlik slug zorunludur.');
    const preview = req.query['preview'] === '1' || req.query['preview'] === 'true';
    const event = await eventService.getEventDetailBySlug(req.actor, slug, { preview });
    res.setHeader('Vary', 'Cookie');
    if (!req.actor && !preview) {
      res.setHeader(
        'Cache-Control',
        'public, max-age=30, s-maxage=120, stale-while-revalidate=600',
      );
    } else {
      res.setHeader('Cache-Control', 'private, no-store');
    }
    res.json({ event });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const event = await eventService.createEvent(
      req.actor,
      req.body as CreateEventInput,
      getMeta(req),
    );
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function handleUpdateEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const event = await eventService.updateEvent(
      req.actor,
      eventId,
      req.body as UpdateEventInput,
      getMeta(req),
    );
    res.json({ event });
  } catch (err) {
    next(err);
  }
}

export async function handleCloneEvent(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Kaynak etkinlik ID zorunludur.');
    const event = await eventService.cloneEventFromPrevious(
      req.actor,
      eventId,
      req.body as CloneEventInput,
      getMeta(req),
    );
    res.status(201).json({ event });
  } catch (err) {
    next(err);
  }
}

export async function handleListThemes(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const snapshots = await themeService.listThemeSnapshots(req.actor, eventId);
    res.json({ snapshots });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateThemeSnapshot(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const snapshot = await themeService.createThemeSnapshot(
      req.actor,
      eventId,
      req.body as CreateThemeSnapshotInput,
      getMeta(req),
    );
    res.status(201).json({ snapshot });
  } catch (err) {
    next(err);
  }
}

export async function handleActivateThemeSnapshot(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const snapshotId = getParam(req, 'snapshotId', 'Tema sürümü ID zorunludur.');
    const snapshot = await themeService.activateExistingThemeSnapshot(
      req.actor,
      eventId,
      snapshotId,
      getMeta(req),
    );
    res.json({ snapshot });
  } catch (err) {
    next(err);
  }
}

export async function handleAddFaq(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const faq = await eventService.addEventFaq(req.actor, eventId, req.body as UpsertFaqInput);
    res.status(201).json({ faq });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteFaq(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const faqId = getParam(req, 'faqId', 'SSS ID zorunludur.');
    await eventService.removeEventFaq(req.actor, eventId, faqId);
    res.json({ message: 'SSS kaydı silindi.' });
  } catch (err) {
    next(err);
  }
}

export async function handleAddScheduleItem(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const item = await eventService.addScheduleItem(
      req.actor,
      eventId,
      req.body as UpsertScheduleItemInput,
    );
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
}

export async function handleDeleteScheduleItem(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = getParam(req, 'eventId', 'Etkinlik ID zorunludur.');
    const itemId = getParam(req, 'itemId', 'Takvim öğesi ID zorunludur.');
    await eventService.removeScheduleItem(req.actor, eventId, itemId);
    res.json({ message: 'Takvim öğesi silindi.' });
  } catch (err) {
    next(err);
  }
}
