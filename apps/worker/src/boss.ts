import PgBoss from 'pg-boss';
import pino from 'pino';

export const workerLogger = pino({
  level: process.env['LOG_LEVEL'] ?? 'info',
  redact: {
    paths: ['password', '*.password', 'token', '*.token', 'secret', '*.secret'],
    censor: '[REDACTED]',
  },
  base: { service: 'jam-atlas-worker' },
});

export function createBoss(connectionString: string, schema = 'pgboss'): PgBoss {
  const boss = new PgBoss({
    connectionString,
    schema,
  });

  boss.on('error', (err) => {
    workerLogger.error({ err }, 'pg-boss hatasi');
  });

  return boss;
}
