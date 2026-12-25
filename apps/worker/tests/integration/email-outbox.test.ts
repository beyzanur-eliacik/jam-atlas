import crypto from 'node:crypto';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { config as loadDotenv } from 'dotenv';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SmtpEmailAdapter } from '../../src/adapters/smtp.adapter.js';
import { processOutboxBatch } from '../../src/jobs/email-outbox.job.js';

loadDotenv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });

function encryptForTest(payload: Record<string, unknown>, secret: string): string {
  const key = crypto.createHash('sha256').update(secret, 'utf8').digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

describe('email outbox -> worker -> Mailpit uctan uca entegrasyon testi', () => {
  const testDbUrl = process.env['TEST_DATABASE_URL'];
  const encryptionKey = process.env['OUTBOX_ENCRYPTION_KEY'];
  if (!testDbUrl || !encryptionKey) {
    throw new Error('TEST_DATABASE_URL ve OUTBOX_ENCRYPTION_KEY tanimli olmalidir.');
  }

  const prisma = new PrismaClient({ datasources: { db: { url: testDbUrl } } });
  const adapter = new SmtpEmailAdapter();

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('sifreli outbox kaydini Mailpit e gonderir ve hassas payload i veritabanindan siler', async () => {
    const marker = `test-${Date.now()}`;
    const recipient = `${marker}@ogr.balikesir.edu.tr`;
    const encryptedPayload = encryptForTest(
      {
        fullName: 'Mailpit Test Kullanicisi',
        actionUrl: `http://localhost:5173/reset-password?token=${marker}`,
        expiresMinutes: 30,
      },
      encryptionKey,
    );

    const outbox = await prisma.emailOutbox.create({
      data: {
        recipientEmail: recipient,
        templateKey: 'password_reset',
        subject: `Jam Atlas Test ${marker}`,
        encryptedPayload,
      },
    });

    const result = await processOutboxBatch({
      prisma,
      emailAdapter: adapter,
      encryptionKey,
      outboxId: outbox.id,
    });

    expect(result.sentCount).toBe(1);
    expect(result.failedCount).toBe(0);

    const updated = await prisma.emailOutbox.findUniqueOrThrow({ where: { id: outbox.id } });
    expect(updated.status).toBe('sent');
    expect(updated.encryptedPayload).toBeNull();
    expect(updated.sentAt).not.toBeNull();

    // Mailpit HTTP API uzerinden e-postanin gercekten ulastigini dogrula
    const mailpitRes = await fetch(`http://localhost:8025/api/v1/search?query=${marker}`);
    expect(mailpitRes.status).toBe(200);
    const mailpitJson = (await mailpitRes.json()) as {
      total: number;
      messages: Array<{ Subject: string }>;
    };
    expect(mailpitJson.total).toBeGreaterThanOrEqual(1);
    expect(mailpitJson.messages[0]?.Subject).toContain(marker);
  });
});
