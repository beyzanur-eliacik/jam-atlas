import { Router } from 'express';
import { jamController } from '../controllers/jam.controller.js';

export const jamRouter: Router = Router();

// Creative Inputs
jamRouter.get('/events/:eventId/creative-inputs', jamController.listCreativeInputs);
jamRouter.put('/events/:eventId/creative-inputs/me', jamController.upsertCreativeInput);

// Teams
jamRouter.get('/events/:eventId/teams', jamController.listTeams);
jamRouter.post('/events/:eventId/teams', jamController.createTeam);

// Invites
jamRouter.post('/teams/:teamId/invites', jamController.createInvite);
jamRouter.get('/team-invites/me', jamController.listMyInvites);
jamRouter.post('/team-invites/:inviteId/respond', jamController.respondInvite);

// Compatibility
jamRouter.post('/events/:eventId/compatibility/calculate', jamController.calculateCompatibility);
jamRouter.get('/events/:eventId/compatibility/me', jamController.listCompatibility);

// Heartbeats
jamRouter.get('/teams/:teamId/heartbeats', jamController.listHeartbeats);
jamRouter.post('/teams/:teamId/heartbeats', jamController.createHeartbeat);