import { createBoss, workerLogger } from './boss.js';
import { getWorkerEnv } from './config/env.js';
import { registerSampleEchoJob } from './jobs/sample-echo.job.js';

async function bootstrap(): Promise<void> {
  const env = getWorkerEnv();
  const boss = createBoss(env.DATABASE_URL);

  await boss.start();
  await registerSampleEchoJob(boss);

  workerLogger.info('Jam Atlas worker baslatildi ve kuyruk dinleniyor');

  const shutdown = async (signal: string) => {
    workerLogger.info({ signal }, 'Worker kapatiliyor');
    await boss.stop({ graceful: true, timeout: 5000 });
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap().catch((err: unknown) => {
  workerLogger.fatal({ err }, 'Worker baslatilamadi');
  process.exit(1);
});
