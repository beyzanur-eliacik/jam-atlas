import { createTempUserSchema, setUserStatusSchema, updateProfileSchema } from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import * as userController from '../controllers/user.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const userRouter: ExpressRouter = Router();

userRouter.get('/', userController.handleListUsers);
userRouter.post('/temp', validateBody(createTempUserSchema), userController.handleCreateTempUser);
userRouter.get('/:userId', userController.handleGetUser);
userRouter.patch(
  '/:userId/profile',
  validateBody(updateProfileSchema),
  userController.handleUpdateUserProfile,
);
userRouter.patch(
  '/:userId/status',
  validateBody(setUserStatusSchema),
  userController.handleSetUserStatus,
);
