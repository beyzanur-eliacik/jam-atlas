import crypto from 'node:crypto';
import { JOB_NAMES } from '@jam-atlas/shared';
import type { PrismaClient } from '@prisma/client';
import type PgBoss from 'pg-boss';
import {
  renderOutboxTemplate,
  SmtpEmailAdapter,
  type EmailAdapter,
} from '../adapters/smtp.adapter.js';
import { workerLogger } from '../boss.js';
import { getWorkerEnv } from '../config/env.js';

function decryptOutboxPayload(encoded: string, secret: string): Record<string, unknown> {
  const parts = encoded.split('.');
  if (parts.length !== 3) {
    throw new Error('Gecersiz outbox sifreli yuk formati.');
  }
  const [ivB64, tagB64, dataB64] = parts as [string, string, string];
  const key = crypto.createHash('sha256').update(secret, 'utf8').digest();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString('utf8')) as Record<string, unknown>;
}

export async function processOutboxBatch(options: {
  prisma: PrismaClient;
  emailAdapter: EmailAdapter;
  encryptionKey: string;
  outboxId?: string;
}): Promise<{ sentCount: number; failedCount: number }> {
  const now = new Date();
  const candidates = await options.prisma.emailOutbox.findMany({
    where: {
      ...(options.outboxId ? { id: options.outboxId } : {}),
      status: { in: ['pending', 'failed'] },
      nextRetryAt: { lte: now },
      attemptCount: { lt: 5 },
    },
    orderBy: { createdAt: 'asc' },
    take: 20,
  });

  let sentCount = 0;
  let failedCount = 0;

  for (const row of candidates) {
    // Atomik olarak processing durumuna cek (cift gonderimi engeller)
    const claimed = await options.prisma.emailOutbox.updateMany({
      where: { id: row.id, status: { in: ['pending', 'failed'] } },
      data: { status: 'processing' },
    });
    if (claimed.count === 0) continue;

    try {
      const payload = row.encryptedPayload
        ? decryptOutboxPayload(row.encryptedPayload, options.encryptionKey)
        : {};
      const rendered = renderOutboxTemplate(row.templateKey, payload);

      await options.emailAdapter.send({
        to: row.recipientEmail,
        subject: row.subject,
        text: rendered.text,
        html: rendered.html,
      });

      // Gonderim tamamlaninca hassas payload temizlenir
      await options.prisma.emailOutbox.update({
        where: { id: row.id },
        data: {
          status: 'sent',
          sentAt: new Date(),
          encryptedPayload: null,
          lastError: null,
        },
      });
      sentCount += 1;
      workerLogger.info(
        { outboxId: row.id, templateKey: row.templateKey },
        'Outbox e-postasi gonderildi',
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bilinmeyen SMTP hatasi';
      const nextAttempt = row.attemptCount + 1;
      const delaySeconds = Math.min(300, 15 * 2 ** nextAttempt);

      await options.prisma.emailOutbox.update({
        where: { id: row.id },
        data: {
          status: 'failed',
          attemptCount: nextAttempt,
          lastError: message.slice(0, 500),
          nextRetryAt: new Date(Date.now() + delaySeconds * 1000),
        },
      });
      failedCount += 1;
      workerLogger.error(
        { outboxId: row.id, attempt: nextAttempt },
        'Outbox e-postasi gonderilemedi',
      );
    }
  }

  return { sentCount, failedCount };
}

export async function registerEmailOutboxJob(
  boss: PgBoss,
  prisma: PrismaClient,
  emailAdapter: EmailAdapter = new SmtpEmailAdapter(),
): Promise<void> {
  const env = getWorkerEnv();
  await boss.createQueue(JOB_NAMES.PROCESS_EMAIL_OUTBOX);

  await boss.work<{ outboxId?: string }>(JOB_NAMES.PROCESS_EMAIL_OUTBOX, async (jobs) => {
    for (const job of jobs) {
      await processOutboxBatch({
        prisma,
        emailAdapter,
        encryptionKey: env.OUTBOX_ENCRYPTION_KEY,
        outboxId: job.data?.outboxId,
      });
    }
  });
}
