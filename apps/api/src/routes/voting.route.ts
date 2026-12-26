import { castVoteSchema, createVotingCriterionSchema } from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import { votingController } from '../controllers/voting.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const votingRouter: ExpressRouter = Router();

votingRouter.get('/events/:eventId/voting/criteria', votingController.listCriteria);
votingRouter.post(
  '/events/:eventId/voting/criteria',
  validateBody(createVotingCriterionSchema),
  votingController.createCriterion,
);
votingRouter.post(
  '/submissions/:submissionId/votes',
  validateBody(castVoteSchema),
  votingController.castVote,
);
votingRouter.get('/events/:eventId/voting/results', votingController.getResults);
