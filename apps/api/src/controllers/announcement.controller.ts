import type { CreateAnnouncementInput } from '@jam-atlas/shared';
import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../lib/errors.js';
import * as announcementService from '../services/announcement.service.js';

function getMeta(req: Request) {
  return {
    ipAddress: req.ip || 'unknown',
    userAgent: req.get('user-agent') ?? null,
  };
}

export async function handleListEventAnnouncements(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.params['eventId'] === 'string' ? req.params['eventId'] : '';
    if (!eventId) throw new ValidationError('Etkinlik ID zorunludur.');
    const announcements = await announcementService.listEventAnnouncements(req.actor, eventId);
    res.json({ announcements });
  } catch (err) {
    next(err);
  }
}

export async function handleCreateAnnouncement(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.params['eventId'] === 'string' ? req.params['eventId'] : '';
    if (!eventId) throw new ValidationError('Etkinlik ID zorunludur.');
    const announcement = await announcementService.createAnnouncement(
      req.actor,
      eventId,
      req.body as CreateAnnouncementInput,
      getMeta(req),
    );
    res.status(201).json({ announcement });
  } catch (err) {
    next(err);
  }
}

export async function handleListMyNotifications(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const notifications = await announcementService.listMyNotifications(req.actor);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
}

export async function handleMarkNotificationRead(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const notificationId =
      typeof req.params['notificationId'] === 'string' ? req.params['notificationId'] : '';
    if (!notificationId) throw new ValidationError('Bildirim ID zorunludur.');
    const notification = await announcementService.markNotificationAsRead(
      req.actor,
      notificationId,
    );
    res.json({ notification });
  } catch (err) {
    next(err);
  }
}
