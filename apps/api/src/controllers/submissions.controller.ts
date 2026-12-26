import type {
  CreateGameBuildInput,
  CreateSubmissionInput,
  UpdateSubmissionStatusInput,
} from '@jam-atlas/shared';
import type { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../lib/errors.js';
import { submissionsService } from '../services/submissions.service.js';

export const submissionsController = {
  list: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await submissionsService.listByEvent(req.actor, String(req.params.eventId));
      res.json(items);
    } catch (e) {
      next(e);
    }
  },
  getById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const item = await submissionsService.getById(req.actor, String(req.params.submissionId));
      res.json(item);
    } catch (e) {
      next(e);
    }
  },
  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await submissionsService.create(
        req.actor,
        String(req.params.eventId),
        req.body as CreateSubmissionInput,
      );
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },
  updateStatus: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await submissionsService.updateStatus(
        req.actor,
        String(req.params.submissionId),
        req.body as UpdateSubmissionStatusInput,
      );
      res.json(updated);
    } catch (e) {
      next(e);
    }
  },
  addBuild: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const build = await submissionsService.addBuild(
        req.actor,
        String(req.params.submissionId),
        req.body as CreateGameBuildInput,
      );
      res.status(201).json(build);
    } catch (e) {
      next(e);
    }
  },
  uploadWebBuild: async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new ValidationError('Oyun paketi dosyası seçilmelidir.');
      }
      const bodyRecord = (req.body ?? {}) as Record<string, unknown>;
      const rawVersion =
        typeof bodyRecord['version'] === 'string' ? bodyRecord['version'] : undefined;
      const build = await submissionsService.uploadIsolatedWebBuild(
        req.actor,
        String(req.params.submissionId),
        {
          buffer: req.file.buffer,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          version: rawVersion,
        },
      );
      res.status(201).json(build);
    } catch (e) {
      next(e);
    }
  },
};
