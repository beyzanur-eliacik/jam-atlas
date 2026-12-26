import type {
  AutoFormTeamsInput,
  CreateHeartbeatInput,
  CreateTeamInput,
  CreateTeamInviteInput,
  CreativeInputUpsertInput,
  RespondTeamInviteInput,
  UpdateJamConfigInput,
  UpsertJamThemeInput,
} from '@jam-atlas/shared';
import type { Request, Response, NextFunction } from 'express';
import { jamConfigService } from '../services/jam-config.service.js';
import { jamService } from '../services/jam.service.js';

export const jamController = {
  upsertCreativeInput: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.upsertCreativeInput(
        req.actor,
        String(req.params.eventId),
        req.body as CreativeInputUpsertInput,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  listCreativeInputs: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.listCreativeInputs(req.actor, String(req.params.eventId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  createTeam: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.createTeam(
        req.actor,
        String(req.params.eventId),
        req.body as CreateTeamInput,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  listTeams: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.listTeams(req.actor, String(req.params.eventId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  createInvite: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.createInvite(
        req.actor,
        String(req.params.teamId),
        req.body as CreateTeamInviteInput,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  listMyInvites: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.listMyInvites(req.actor);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  respondInvite: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.respondInvite(
        req.actor,
        String(req.params.inviteId),
        req.body as RespondTeamInviteInput,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  calculateCompatibility: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.calculateCompatibilityForUser(
        req.actor,
        String(req.params.eventId),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  listCompatibility: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.listCompatibilityScores(
        req.actor,
        String(req.params.eventId),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  createHeartbeat: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.createHeartbeat(
        req.actor,
        String(req.params.teamId),
        req.body as CreateHeartbeatInput,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },

  listHeartbeats: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.listHeartbeats(req.actor, String(req.params.teamId));
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  getJamConfig: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cfg = await jamConfigService.getOrCreate(req.actor, String(req.params.eventId));
      res.json(cfg);
    } catch (err) {
      next(err);
    }
  },

  updateJamConfig: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const cfg = await jamConfigService.update(
        req.actor,
        String(req.params.eventId),
        req.body as UpdateJamConfigInput,
      );
      res.json(cfg);
    } catch (err) {
      next(err);
    }
  },

  getJamTheme: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const theme = await jamConfigService.getTheme(req.actor, String(req.params.eventId));
      res.json(theme);
    } catch (err) {
      next(err);
    }
  },

  upsertJamTheme: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updated = await jamConfigService.upsertTheme(
        req.actor,
        String(req.params.eventId),
        req.body as UpsertJamThemeInput,
      );
      res.json(updated);
    } catch (err) {
      next(err);
    }
  },

  removeTeamMember: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.leaveOrRemoveMember(
        req.actor,
        String(req.params.teamId),
        String(req.params.userId),
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  previewAutoFormTeams: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.autoFormTeams(
        req.actor,
        String(req.params.eventId),
        req.body as AutoFormTeamsInput,
        false,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  confirmAutoFormTeams: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await jamService.autoFormTeams(
        req.actor,
        String(req.params.eventId),
        req.body as AutoFormTeamsInput,
        true,
      );
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  },
};
