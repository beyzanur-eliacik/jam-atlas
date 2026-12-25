import { createApp } from './app.js';
import { getEnv } from './config/env.js';
import { stopApiBoss } from './lib/boss.js';
import { logger } from './lib/logger.js';
import { disconnectPrisma } from './lib/prisma.js';

function bootstrap(): void {
  // Env dogrulamasi eksikse uygulama hic baslamaz
  const env = getEnv();
  const app = createApp();

  const server = app.listen(env.API_PORT, env.API_HOST, () => {
    logger.info(
      { host: env.API_HOST, port: env.API_PORT, nodeEnv: env.NODE_ENV },
      'Jam Atlas API baslatildi',
    );
  });

  const shutdown = (signal: string) => {
    logger.info({ signal }, 'API kapatiliyor');
    server.close(() => {
      void Promise.all([stopApiBoss(), disconnectPrisma()]).finally(() => {
        process.exit(0);
      });
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

try {
  bootstrap();
} catch (err: unknown) {
  logger.fatal({ err }, 'API baslatilamadi');
  process.exit(1);
}
