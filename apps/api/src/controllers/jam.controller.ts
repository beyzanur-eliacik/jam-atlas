import type { Request, Response, NextFunction } from 'express';
import {
  createHeartbeatSchema,
  createTeamInviteSchema,
  createTeamSchema,
  creativeInputUpsertSchema,
  respondTeamInviteSchema,
} from '@jam-atlas/shared';
import { jamService } from '../services/jam.service.js';

function getUserId(req: Request): string {
  const user = (req as Request & { user?: { id: string } }).user;
  if (!user?.id) {
    throw Object.assign(new Error('Oturum açmanız gerekiyor.'), { status: 401 });
  }
  return user.id;
}

export const jamController = {
  async upsertCreativeInput(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const parsed = creativeInputUpsertSchema.parse(req.body);
      const result = await jamService.upsertCreativeInput(String(req.params.eventId), userId, parsed);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async listCreativeInputs(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await jamService.listCreativeInputs(String(req.params.eventId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async createTeam(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const parsed = createTeamSchema.parse(req.body);
      const result = await jamService.createTeam(String(req.params.eventId), userId, parsed);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listTeams(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await jamService.listTeams(String(req.params.eventId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async createInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const parsed = createTeamInviteSchema.parse(req.body);
      const result = await jamService.createInvite(String(req.params.teamId), userId, parsed);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listMyInvites(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const result = await jamService.listMyInvites(userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async respondInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const parsed = respondTeamInviteSchema.parse(req.body);
      const result = await jamService.respondInvite(String(req.params.inviteId), userId, parsed);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async calculateCompatibility(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const result = await jamService.calculateCompatibilityForUser(String(req.params.eventId), userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async listCompatibility(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const result = await jamService.listCompatibilityScores(String(req.params.eventId), userId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  async createHeartbeat(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = getUserId(req);
      const parsed = createHeartbeatSchema.parse(req.body);
      const result = await jamService.createHeartbeat(String(req.params.teamId), userId, parsed);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  async listHeartbeats(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await jamService.listHeartbeats(String(req.params.teamId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
};