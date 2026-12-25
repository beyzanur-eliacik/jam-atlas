import pino, { type DestinationStream, type Logger } from 'pino';

export const SENSITIVE_REDACT_PATHS = [
  'password',
  '*.password',
  'passwordHash',
  '*.passwordHash',
  'token',
  '*.token',
  'tokenHash',
  '*.tokenHash',
  'secret',
  '*.secret',
  'studentNumber',
  '*.studentNumber',
  'transcriptPath',
  '*.transcriptPath',
  'req.headers.authorization',
  'req.headers.cookie',
  'headers.authorization',
  'headers.cookie',
];

export function createLogger(options?: {
  level?: string;
  destination?: DestinationStream;
}): Logger {
  return pino(
    {
      level: options?.level ?? process.env['LOG_LEVEL'] ?? 'info',
      redact: {
        paths: SENSITIVE_REDACT_PATHS,
        censor: '[REDACTED]',
      },
      base: { service: 'jam-atlas-api' },
    },
    options?.destination,
  );
}

export const logger = createLogger();
