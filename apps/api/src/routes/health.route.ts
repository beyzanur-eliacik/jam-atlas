import { Router, type Router as ExpressRouter } from 'express';
import { handleHealthCheck } from '../controllers/health.controller.js';

export const healthRouter: ExpressRouter = Router();

healthRouter.get('/', handleHealthCheck);
