import path from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createBoss } from '../../src/boss.js';
import {
  enqueueSampleEchoJob,
  registerSampleEchoJob,
  type EchoJobResult,
} from '../../src/jobs/sample-echo.job.js';

loadDotenv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });

describe('pg-boss ornek is entegrasyon testi', () => {
  const testDbUrl = process.env['TEST_DATABASE_URL'];
  if (!testDbUrl) {
    throw new Error('TEST_DATABASE_URL tanimli olmalidir.');
  }

  const boss = createBoss(testDbUrl, 'pgboss_test');

  beforeAll(async () => {
    await boss.start();
  });

  afterAll(async () => {
    await boss.stop({ graceful: true, timeout: 5000 });
  });

  it('kuyruga atilan sample-echo isini uctan uca tuketir', async () => {
    const processedPromise = new Promise<EchoJobResult>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Worker isi zaman asimina ugradi')), 10000);

      void registerSampleEchoJob(boss, (result) => {
        clearTimeout(timeout);
        resolve(result);
      });
    });

    const jobId = await enqueueSampleEchoJob(boss, {
      requestId: 'faz0-echo-001',
      message: 'Harita masasi hazir: ğ ş ı İ',
      createdAt: new Date().toISOString(),
    });

    expect(jobId).toBeTruthy();
    const result = await processedPromise;
    expect(result.requestId).toBe('faz0-echo-001');
    expect(result.echoedMessage).toBe('Harita masasi hazir: ğ ş ı İ');
  });
});
