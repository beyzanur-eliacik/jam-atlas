import { assignRoleSchema } from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import * as roleController from '../controllers/role.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const roleRouter: ExpressRouter = Router();

roleRouter.get('/events', roleController.handleListAccessibleEvents);
roleRouter.get('/definitions', roleController.handleListRoleDefinitions);
roleRouter.get('/events/:eventId/assignments', roleController.handleListEventRoles);
roleRouter.post(
  '/events/:eventId/assignments',
  validateBody(assignRoleSchema),
  roleController.handleAssignEventRole,
);
roleRouter.post(
  '/assignments',
  validateBody(assignRoleSchema),
  roleController.handleAssignEventRole,
);
roleRouter.delete('/assignments/:assignmentId', roleController.handleRevokeRole);
