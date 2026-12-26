import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { NotFoundError } from './lib/errors.js';
import { csrfMiddleware } from './middlewares/csrf.middleware.js';
import { errorHandler } from './middlewares/error-handler.js';
import { mustChangePasswordGate } from './middlewares/must-change-password.middleware.js';
import { sessionMiddleware } from './middlewares/session.middleware.js';
import { announcementRouter } from './routes/announcement.route.js';
import { applicationRouter } from './routes/application.route.js';
import { attendanceRouter } from './routes/attendance.route.js';
import { auditRouter } from './routes/audit.route.js';
import { authRouter } from './routes/auth.route.js';
import { emailTemplateRouter } from './routes/email-template.route.js';
import { eventRouter } from './routes/event.route.js';
import { fileRouter } from './routes/file.route.js';
import { healthRouter } from './routes/health.route.js';
import { jamRouter } from './routes/jam.route.js';
import { submissionsRouter } from './routes/submissions.route.js';
import { votingRouter } from './routes/voting.route.js';
import { mediaRouter } from './routes/media.route.js';
import { journeyRouter } from './routes/journey.route.js';
import { reportsRouter } from './routes/reports.route.js';
import { notificationsRouter } from './routes/notifications.route.js';
import { payoutRouter } from './routes/payout.route.js';
import { roleRouter } from './routes/role.route.js';
import { trainingRouter } from './routes/training.route.js';
import { userRouter } from './routes/user.route.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  app.use('/health', healthRouter);
  app.use('/api/health', healthRouter);

  app.use('/api', sessionMiddleware);
  app.use('/api', csrfMiddleware);
  app.use('/api', mustChangePasswordGate);

  app.use('/api/auth', authRouter);
  app.use('/api/users', userRouter);
  app.use('/api/roles', roleRouter);
  app.use('/api/audit-logs', auditRouter);
  app.use('/api/events', eventRouter);
  app.use('/api/announcements', announcementRouter);
  app.use('/api/applications', applicationRouter);
  app.use('/api/email-templates', emailTemplateRouter);
  app.use('/api/files', fileRouter);
  app.use('/api', trainingRouter);
  app.use('/api', payoutRouter);
  app.use('/api', attendanceRouter);
  app.use('/api', jamRouter);
  app.use('/api', submissionsRouter);
  app.use('/api', votingRouter);
  app.use('/api', mediaRouter);
  app.use('/api', journeyRouter);
  app.use('/api', reportsRouter);
  app.use('/api', notificationsRouter);

  app.use((_req, _res, next) => {
    next(new NotFoundError('Istenen API uc noktasi bulunamadi.'));
  });

  app.use(errorHandler);

  return app;
}
