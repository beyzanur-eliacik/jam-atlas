import {
  autoFormTeamsSchema,
  createHeartbeatSchema,
  createTeamInviteSchema,
  createTeamSchema,
  creativeInputUpsertSchema,
  respondTeamInviteSchema,
  updateJamConfigSchema,
  upsertJamThemeSchema,
} from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import { jamController } from '../controllers/jam.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const jamRouter: ExpressRouter = Router();

// Creative Inputs
jamRouter.get('/events/:eventId/creative-inputs', jamController.listCreativeInputs);
jamRouter.put(
  '/events/:eventId/creative-inputs/me',
  validateBody(creativeInputUpsertSchema),
  jamController.upsertCreativeInput,
);

// Teams
jamRouter.get('/events/:eventId/teams', jamController.listTeams);
jamRouter.post('/events/:eventId/teams', validateBody(createTeamSchema), jamController.createTeam);

// Invites
jamRouter.post(
  '/teams/:teamId/invites',
  validateBody(createTeamInviteSchema),
  jamController.createInvite,
);
jamRouter.get('/team-invites/me', jamController.listMyInvites);
jamRouter.post(
  '/team-invites/:inviteId/respond',
  validateBody(respondTeamInviteSchema),
  jamController.respondInvite,
);

// Compatibility
jamRouter.post('/events/:eventId/compatibility/calculate', jamController.calculateCompatibility);
jamRouter.get('/events/:eventId/compatibility/me', jamController.listCompatibility);

// Heartbeats
jamRouter.get('/teams/:teamId/heartbeats', jamController.listHeartbeats);
jamRouter.post(
  '/teams/:teamId/heartbeats',
  validateBody(createHeartbeatSchema),
  jamController.createHeartbeat,
);

// Jam Config & Theme
jamRouter.get('/events/:eventId/jam-config', jamController.getJamConfig);
jamRouter.put(
  '/events/:eventId/jam-config',
  validateBody(updateJamConfigSchema),
  jamController.updateJamConfig,
);
jamRouter.get('/events/:eventId/jam-theme', jamController.getJamTheme);
jamRouter.put(
  '/events/:eventId/jam-theme',
  validateBody(upsertJamThemeSchema),
  jamController.upsertJamTheme,
);
jamRouter.delete('/teams/:teamId/members/:userId', jamController.removeTeamMember);
jamRouter.post(
  '/events/:eventId/teams/auto-form/preview',
  validateBody(autoFormTeamsSchema),
  jamController.previewAutoFormTeams,
);
jamRouter.post(
  '/events/:eventId/teams/auto-form/confirm',
  validateBody(autoFormTeamsSchema),
  jamController.confirmAutoFormTeams,
);
