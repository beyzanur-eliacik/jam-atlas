import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { config as loadDotenv } from 'dotenv';

loadDotenv({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });
loadDotenv({ path: path.resolve(process.cwd(), '.env.test'), quiet: true });

export function getTestDatabaseUrl(): string {
  const url = process.env['TEST_DATABASE_URL'];
  if (!url) {
    throw new Error(
      'TEST_DATABASE_URL tanimli degil. Entegrasyon testleri gelistirme veritabanini korumak icin ayri TEST_DATABASE_URL gerektirir.',
    );
  }
  return url;
}

export function createTestPrismaClient(): PrismaClient {
  const url = getTestDatabaseUrl();
  process.env['DATABASE_URL'] = url;
  return new PrismaClient({
    datasources: {
      db: { url },
    },
  });
}

/**
 * Her test paketi oncesinde _prisma_migrations ve pgboss semalari haric
 * tum public tablolari temizler.
 */
export async function resetTestDatabase(prisma: PrismaClient): Promise<void> {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename NOT IN ('_prisma_migrations', 'role_definitions')
  `;

  if (tables.length === 0) {
    return;
  }

  const quoted = tables.map((t) => `"public"."${t.tablename}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${quoted} RESTART IDENTITY CASCADE;`);
}
