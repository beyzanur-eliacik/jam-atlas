import { Router } from 'express';
import {
  createSessionSchema,
  updateSessionActualMinutesSchema,
  createMaterialSchema,
  createQuestionSchema,
  answerQuestionSchema,
  createEvaluationSchema,
} from '@jam-atlas/shared';
import { validateBody } from '../middlewares/validate.middleware.js';
import { trainingController } from '../controllers/training.controller.js';

export const trainingRouter: Router = Router();

trainingRouter.get('/events/:eventId/training/sessions', trainingController.listSessions);
trainingRouter.post(
  '/events/:eventId/training/sessions',
  validateBody(createSessionSchema),
  trainingController.createSession,
);
trainingRouter.get('/training/sessions/:sessionId', trainingController.getSessionDetail);
trainingRouter.patch(
  '/training/sessions/:sessionId/actual-minutes',
  validateBody(updateSessionActualMinutesSchema),
  trainingController.updateActualMinutes,
);
trainingRouter.post(
  '/training/sessions/:sessionId/materials',
  validateBody(createMaterialSchema),
  trainingController.addMaterial,
);
trainingRouter.post(
  '/training/sessions/:sessionId/questions',
  validateBody(createQuestionSchema),
  trainingController.askQuestion,
);
trainingRouter.post(
  '/training/questions/:questionId/answer',
  validateBody(answerQuestionSchema),
  trainingController.answerQuestion,
);
trainingRouter.post(
  '/training/sessions/:sessionId/evaluations',
  validateBody(createEvaluationSchema),
  trainingController.submitEvaluation,
);
trainingRouter.get(
  '/training/sessions/:sessionId/evaluations/summary',
  trainingController.getEvaluationSummary,
);
