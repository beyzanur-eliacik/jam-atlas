import { Router, type Router as ExpressRouter } from 'express';
import * as announcementController from '../controllers/announcement.controller.js';

export const notificationsRouter: ExpressRouter = Router();

notificationsRouter.get('/notifications/me', announcementController.handleListMyNotifications);
notificationsRouter.patch(
  '/notifications/:notificationId/read',
  announcementController.handleMarkNotificationRead,
);
