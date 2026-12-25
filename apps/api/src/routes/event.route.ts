import {
  cloneEventSchema,
  createEventSchema,
  createThemeSnapshotSchema,
  updateEventSchema,
  upsertFaqSchema,
  upsertScheduleItemSchema,
} from '@jam-atlas/shared';
import { Router, type Router as ExpressRouter } from 'express';
import * as eventController from '../controllers/event.controller.js';
import { validateBody } from '../middlewares/validate.middleware.js';

export const eventRouter: ExpressRouter = Router();

eventRouter.get('/', eventController.handleListPublicEvents);
eventRouter.get('/by-slug/:slug', eventController.handleGetEventBySlug);
eventRouter.post('/', validateBody(createEventSchema), eventController.handleCreateEvent);
eventRouter.patch('/:eventId', validateBody(updateEventSchema), eventController.handleUpdateEvent);
eventRouter.post(
  '/:eventId/clone',
  validateBody(cloneEventSchema),
  eventController.handleCloneEvent,
);

eventRouter.get('/:eventId/themes', eventController.handleListThemes);
eventRouter.post(
  '/:eventId/themes',
  validateBody(createThemeSnapshotSchema),
  eventController.handleCreateThemeSnapshot,
);
eventRouter.post(
  '/:eventId/themes/:snapshotId/activate',
  eventController.handleActivateThemeSnapshot,
);

eventRouter.post('/:eventId/faqs', validateBody(upsertFaqSchema), eventController.handleAddFaq);
eventRouter.delete('/:eventId/faqs/:faqId', eventController.handleDeleteFaq);

eventRouter.post(
  '/:eventId/schedule',
  validateBody(upsertScheduleItemSchema),
  eventController.handleAddScheduleItem,
);
eventRouter.delete('/:eventId/schedule/:itemId', eventController.handleDeleteScheduleItem);
