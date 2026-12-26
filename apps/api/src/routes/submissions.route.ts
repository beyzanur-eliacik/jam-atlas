import { Router } from 'express';
import { submissionsController } from '../controllers/submissions.controller.js';

export const submissionsRouter: Router = Router();

submissionsRouter.get('/events/:eventId/submissions', submissionsController.list);
submissionsRouter.post('/events/:eventId/submissions', submissionsController.create);
submissionsRouter.get('/submissions/:submissionId', submissionsController.getById);
submissionsRouter.patch('/submissions/:submissionId/status', submissionsController.updateStatus);
submissionsRouter.post('/submissions/:submissionId/builds', submissionsController.addBuild);
