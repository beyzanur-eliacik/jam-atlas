import type {
  AnswerQuestionInput,
  CreateEvaluationInput,
  CreateMaterialInput,
  CreateQuestionInput,
  CreateSessionInput,
  UpdateSessionActualMinutesInput,
} from '@jam-atlas/shared';
import type { Request, Response, NextFunction } from 'express';
import { trainingService } from '../services/training.service.js';

export const trainingController = {
  createSession: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.createSession(
        req.actor,
        String(req.params.eventId),
        req.body as CreateSessionInput,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  listSessions: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.listSessions(req.actor, String(req.params.eventId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  getSessionDetail: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.getSessionDetail(req.actor, String(req.params.sessionId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  updateActualMinutes: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as UpdateSessionActualMinutesInput;
      const data = await trainingService.updateActualMinutes(
        req.actor,
        String(req.params.sessionId),
        body.actualMinutes,
      );
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  addMaterial: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.addMaterial(
        req.actor,
        String(req.params.sessionId),
        req.body as CreateMaterialInput,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  askQuestion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as CreateQuestionInput;
      const data = await trainingService.askQuestion(
        req.actor,
        String(req.params.sessionId),
        body.question,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  answerQuestion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as AnswerQuestionInput;
      const data = await trainingService.answerQuestion(
        req.actor,
        String(req.params.questionId),
        body.answer,
      );
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  submitEvaluation: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = req.body as CreateEvaluationInput;
      const data = await trainingService.submitEvaluation(
        req.actor,
        String(req.params.sessionId),
        body.rating,
        body.comment,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  getEvaluationSummary: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.getEvaluationSummary(
        req.actor,
        String(req.params.sessionId),
      );
      res.json(data);
    } catch (err) {
      next(err);
    }
  },
};
