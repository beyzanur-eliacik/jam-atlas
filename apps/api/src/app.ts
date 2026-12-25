import express, { type Express } from 'express';
import helmet from 'helmet';
import { NotFoundError } from './lib/errors.js';
import { errorHandler } from './middlewares/error-handler.js';
import { healthRouter } from './routes/health.route.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: '1mb' }));

  app.use('/health', healthRouter);
  app.use('/api/health', healthRouter);

  app.use((_req, _res, next) => {
    next(new NotFoundError('Istenen API uc noktasi bulunamadi.'));
  });

  app.use(errorHandler);

  return app;
}
