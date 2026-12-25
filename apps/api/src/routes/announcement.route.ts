import { createAnnouncementSchema } from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import * as announcementController from '../controllers/announcement.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const announcementRouter: ExpressRouter = Router();

announcementRouter.get('/events/:eventId', announcementController.handleListEventAnnouncements);
announcementRouter.post(
  '/events/:eventId',
  validateBody(createAnnouncementSchema),
  announcementController.handleCreateAnnouncement,
);
announcementRouter.get('/notifications/me', announcementController.handleListMyNotifications);
announcementRouter.patch(
  '/notifications/:notificationId/read',
  announcementController.handleMarkNotificationRead,
);
