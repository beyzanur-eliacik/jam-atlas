import type { Request, Response, NextFunction } from 'express';
import { createGameBuildSchema, createSubmissionSchema, updateSubmissionStatusSchema } from '@jam-atlas/shared';
import { submissionsService } from '../services/submissions.service.js';

export const submissionsController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await submissionsService.listByEvent(String(req.params.eventId));
      res.json(items);
    } catch (e) { next(e); }
  },
  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await submissionsService.getById(String(req.params.submissionId));
      if (!item) { res.status(404).json({ message: 'Oyun teslimi bulunamadi.' }); return; }
      res.json(item);
    } catch (e) { next(e); }
  },
  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createSubmissionSchema.parse(req.body);
      const created = await submissionsService.create(String(req.params.eventId), parsed);
      res.status(201).json(created);
    } catch (e) { next(e); }
  },
  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = updateSubmissionStatusSchema.parse(req.body);
      const updated = await submissionsService.updateStatus(String(req.params.submissionId), parsed);
      res.json(updated);
    } catch (e) { next(e); }
  },
  async addBuild(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createGameBuildSchema.parse(req.body);
      const build = await submissionsService.addBuild(String(req.params.submissionId), parsed);
      res.status(201).json(build);
    } catch (e) { next(e); }
  },
};
