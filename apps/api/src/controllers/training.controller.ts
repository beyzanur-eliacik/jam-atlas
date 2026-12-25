import type { Request, Response, NextFunction } from 'express';
import { trainingService } from '../services/training.service.js';

export const trainingController = {
  createSession: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.createSession(String(req.params.eventId), req.body);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  listSessions: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.listSessions(String(req.params.eventId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  getSessionDetail: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.getSessionDetail(String(req.params.sessionId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  updateActualMinutes: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.updateActualMinutes(String(req.params.sessionId), req.body.actualMinutes);
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  addMaterial: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await trainingService.addMaterial(String(req.params.sessionId), userId, req.body);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  askQuestion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await trainingService.askQuestion(String(req.params.sessionId), userId, req.body.question);
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  answerQuestion: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await trainingService.answerQuestion(String(req.params.questionId), userId, req.body.answer);
      res.json(data);
    } catch (err) {
      next(err);
    }
  },

  submitEvaluation: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = (req as Request & { user?: { id: string } }).user!.id;
      const data = await trainingService.submitEvaluation(
        String(req.params.sessionId),
        userId,
        req.body.rating,
        req.body.comment,
      );
      res.status(201).json(data);
    } catch (err) {
      next(err);
    }
  },

  getEvaluationSummary: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await trainingService.getEvaluationSummary(String(req.params.sessionId));
      res.json(data);
    } catch (err) {
      next(err);
    }
  },
};
