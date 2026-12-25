import type { NextFunction, Request, Response } from 'express';
import { ValidationError } from '../lib/errors.js';
import * as fileService from '../services/file.service.js';

export async function handleUploadPublicEventImage(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const eventId = typeof req.params['eventId'] === 'string' ? req.params['eventId'] : '';
    if (!eventId) {
      throw new ValidationError('Etkinlik ID zorunludur.');
    }
    if (!req.file) {
      throw new ValidationError('Yüklenecek görsel dosyası bulunamadı.');
    }

    const uploaded = await fileService.uploadPublicEventImage(
      req.actor,
      {
        eventId,
        buffer: req.file.buffer,
        declaredMimeType: req.file.mimetype,
        originalName: req.file.originalname,
      },
      {
        ipAddress: req.ip || 'unknown',
        userAgent: req.get('user-agent') ?? null,
      },
    );

    res.status(201).json({ file: uploaded });
  } catch (err) {
    next(err);
  }
}
