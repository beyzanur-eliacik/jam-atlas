import { PrismaClient } from '@prisma/client';
import { SmtpEmailAdapter } from './adapters/smtp.adapter.js';
import { createBoss, workerLogger } from './boss.js';
import { getWorkerEnv } from './config/env.js';
import { processOutboxBatch, registerEmailOutboxJob } from './jobs/email-outbox.job.js';
import { registerSampleEchoJob } from './jobs/sample-echo.job.js';

async function bootstrap(): Promise<void> {
  const env = getWorkerEnv();
  const boss = createBoss(env.DATABASE_URL);
  const prisma = new PrismaClient({ datasources: { db: { url: env.DATABASE_URL } } });
  const emailAdapter = new SmtpEmailAdapter();

  await boss.start();
  await registerSampleEchoJob(boss);
  await registerEmailOutboxJob(boss, prisma, emailAdapter);

  // Basarisiz/bekleyen outbox kayitlari icin periyodik tarama
  const sweepTimer = setInterval(() => {
    void processOutboxBatch({
      prisma,
      emailAdapter,
      encryptionKey: env.OUTBOX_ENCRYPTION_KEY,
    }).catch((err: unknown) => {
      workerLogger.error({ err }, 'Outbox periyodik tarama hatasi');
    });
  }, 15_000);

  workerLogger.info('Jam Atlas worker baslatildi ve kuyruk dinleniyor');

  const shutdown = async (signal: string) => {
    workerLogger.info({ signal }, 'Worker kapatiliyor');
    clearInterval(sweepTimer);
    await boss.stop({ graceful: true, timeout: 5000 });
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void bootstrap().catch((err: unknown) => {
  workerLogger.fatal({ err }, 'Worker baslatilamadi');
  process.exit(1);
});
