import { Router } from 'express';
import { journeyController } from '../controllers/journey.controller.js';

export const journeyRouter: Router = Router();

journeyRouter.get('/events/:eventId/journey/me', journeyController.getMyJourney);
