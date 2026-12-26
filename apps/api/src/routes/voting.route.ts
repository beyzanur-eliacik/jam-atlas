import { Router } from 'express';
import { votingController } from '../controllers/voting.controller.js';

export const votingRouter: Router = Router();

votingRouter.get('/events/:eventId/voting/criteria', votingController.listCriteria);
votingRouter.post('/events/:eventId/voting/criteria', votingController.createCriterion);
votingRouter.post('/submissions/:submissionId/votes', votingController.castVote);
votingRouter.get('/events/:eventId/voting/results', votingController.getResults);
