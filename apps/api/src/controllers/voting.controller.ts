import type { Request, Response, NextFunction } from 'express';
import { castVoteSchema, createVotingCriterionSchema } from '@jam-atlas/shared';
import { votingService } from '../services/voting.service.js';

export const votingController = {
  async listCriteria(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await votingService.listCriteria(String(req.params.eventId));
      res.json(items);
    } catch (e) { next(e); }
  },
  async createCriterion(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createVotingCriterionSchema.parse(req.body);
      const created = await votingService.createCriterion(String(req.params.eventId), parsed);
      res.status(201).json(created);
    } catch (e) { next(e); }
  },
  async castVote(req: Request, res: Response, next: NextFunction) {
    try {
      const voterId = (req as Request & { user?: { id: string } }).user?.id ?? String(req.body.voterId ?? '');
      if (!voterId) { res.status(401).json({ message: 'Oy kullanmak için oturum açmalısınız.' }); return; }
      const parsed = castVoteSchema.parse(req.body);
      const vote = await votingService.castVote(String(req.params.submissionId), voterId, parsed);
      res.status(201).json(vote);
    } catch (e) { next(e); }
  },
  async getResults(req: Request, res: Response, next: NextFunction) {
    try {
      const results = await votingService.getResults(String(req.params.eventId));
      res.json(results);
    } catch (e) { next(e); }
  },
};
