import type { CastVoteInput, CreateVotingCriterionInput } from '@jam-atlas/shared';
import type { Request, Response, NextFunction } from 'express';
import { votingService } from '../services/voting.service.js';

export const votingController = {
  listCriteria: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const items = await votingService.listCriteria(req.actor, String(req.params.eventId));
      res.json(items);
    } catch (e) {
      next(e);
    }
  },
  createCriterion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const created = await votingService.createCriterion(
        req.actor,
        String(req.params.eventId),
        req.body as CreateVotingCriterionInput,
      );
      res.status(201).json(created);
    } catch (e) {
      next(e);
    }
  },
  castVote: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const vote = await votingService.castVote(
        req.actor,
        String(req.params.submissionId),
        req.body as CastVoteInput,
      );
      res.status(201).json(vote);
    } catch (e) {
      next(e);
    }
  },
  getResults: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const results = await votingService.getResults(req.actor, String(req.params.eventId));
      res.json(results);
    } catch (e) {
      next(e);
    }
  },
};
