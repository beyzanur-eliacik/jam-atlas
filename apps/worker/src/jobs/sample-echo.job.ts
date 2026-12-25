import { JOB_NAMES, sampleEchoJobSchema, type SampleEchoJobPayload } from '@jam-atlas/shared';
import type PgBoss from 'pg-boss';
import { workerLogger } from '../boss.js';

export interface EchoJobResult {
  requestId: string;
  echoedMessage: string;
  processedAt: string;
}

export async function registerSampleEchoJob(
  boss: PgBoss,
  onProcessed?: (result: EchoJobResult) => void,
): Promise<void> {
  await boss.createQueue(JOB_NAMES.SAMPLE_ECHO);

  await boss.work<SampleEchoJobPayload>(JOB_NAMES.SAMPLE_ECHO, (jobs) => {
    for (const job of jobs) {
      const payload = sampleEchoJobSchema.parse(job.data);
      const result: EchoJobResult = {
        requestId: payload.requestId,
        echoedMessage: payload.message,
        processedAt: new Date().toISOString(),
      };

      workerLogger.info({ jobId: job.id, requestId: result.requestId }, 'Ornek echo isi islendi');

      onProcessed?.(result);
    }
    return Promise.resolve();
  });
}

export async function enqueueSampleEchoJob(
  boss: PgBoss,
  payload: SampleEchoJobPayload,
): Promise<string | null> {
  const validated = sampleEchoJobSchema.parse(payload);
  await boss.createQueue(JOB_NAMES.SAMPLE_ECHO);
  return boss.send(JOB_NAMES.SAMPLE_ECHO, validated);
}
