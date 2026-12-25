import { Router, type Router as ExpressRouter } from 'express';
import * as auditController from '../controllers/audit.controller.js';

export const auditRouter: ExpressRouter = Router();

auditRouter.get('/', auditController.handleListAuditLogs);
