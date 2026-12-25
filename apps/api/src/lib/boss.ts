import { JOB_NAMES } from '@jam-atlas/shared';
import PgBoss from 'pg-boss';
import { getEnv } from '../config/env.js';
import { logger } from './logger.js';

let bossInstance: PgBoss | null = null;
let queueReady = false;

export async function enqueueEmailOutboxProcessing(outboxId: string): Promise<void> {
  const env = getEnv();
  if (env.NODE_ENV === 'test') {
    // Testlerde worker ayri entegrasyon testinde test edilir; HTTP testlerini yavaslatmaz
    return;
  }

  try {
    if (!bossInstance) {
      bossInstance = new PgBoss({ connectionString: env.DATABASE_URL, schema: 'pgboss' });
      bossInstance.on('error', (err) => {
        logger.error({ err }, 'API pg-boss istemci hatasi');
      });
      await bossInstance.start();
    }
    if (!queueReady) {
      await bossInstance.createQueue(JOB_NAMES.PROCESS_EMAIL_OUTBOX);
      queueReady = true;
    }
    await bossInstance.send(JOB_NAMES.PROCESS_EMAIL_OUTBOX, { outboxId });
  } catch (err) {
    // E-posta outbox tablosu kalici oldugu icin worker periyodik supurmeyle de gonderir
    logger.warn({ err, outboxId }, 'Outbox isi anlik tetiklenemedi; kuyruk taramasi devralacak');
  }
}

export async function stopApiBoss(): Promise<void> {
  if (bossInstance) {
    await bossInstance.stop({ graceful: true, timeout: 3000 });
    bossInstance = null;
    queueReady = false;
  }
}
