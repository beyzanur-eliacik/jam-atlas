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
    let resolveProcessed!: (result: EchoJobResult) => void;
    let rejectProcessed!: (err: Error) => void;
    const processedPromise = new Promise<EchoJobResult>((resolve, reject) => {
      resolveProcessed = resolve;
      rejectProcessed = reject;
    });

    const timeout = setTimeout(
      () => rejectProcessed(new Error('Worker isi zaman asimina ugradi')),
      10000,
    );

    try {
      await registerSampleEchoJob(boss, (result) => {
        resolveProcessed(result);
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
    } finally {
      clearTimeout(timeout);
    }
  });
});
