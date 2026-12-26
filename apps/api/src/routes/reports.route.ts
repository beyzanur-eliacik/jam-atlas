import { Router } from 'express';
import { reportsController } from '../controllers/reports.controller.js';

export const reportsRouter: Router = Router();

reportsRouter.get('/events/:eventId/reports', reportsController.getReport);
reportsRouter.get('/events/:eventId/archive', reportsController.getArchive);
reportsRouter.get('/events/:eventId/export', reportsController.exportData);
