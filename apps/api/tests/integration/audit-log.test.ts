import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { disconnectPrisma } from '../../src/lib/prisma.js';
import { recordAudit } from '../../src/services/audit.service.js';
import { createTestPrismaClient, resetTestDatabase } from '../helpers/test-db.js';

describe('audit_logs append-only trigger ve gizli veri korumasi', () => {
  const prisma = createTestPrismaClient();

  beforeAll(async () => {
    await prisma.$connect();
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await disconnectPrisma();
  });

  it('audit_logs tablosunda UPDATE ve DELETE islemleri veritabani trigger i ile hata verir', async () => {
    await recordAudit({
      action: 'audit.test.event',
      resourceType: 'user',
      outcome: 'success',
      metadata: {
        safeNote: 'gorunur',
        password: 'asla-kaydedilmemeli',
        token: 'asla-kaydedilmemeli-token',
      },
    });

    const row = await prisma.auditLog.findFirstOrThrow();
    const metaJson = JSON.stringify(row.metadata);
    expect(metaJson).toContain('gorunur');
    expect(metaJson).not.toContain('asla-kaydedilmemeli');

    await expect(
      prisma.$executeRaw`UPDATE "audit_logs" SET "action" = 'tampered' WHERE "id" = ${row.id}::uuid`,
    ).rejects.toThrow(/append-only/i);

    await expect(
      prisma.$executeRaw`DELETE FROM "audit_logs" WHERE "id" = ${row.id}::uuid`,
    ).rejects.toThrow(/append-only/i);
  });
});
