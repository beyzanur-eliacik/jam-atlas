import pino, { type DestinationStream, type Logger } from 'pino';

export const SENSITIVE_REDACT_PATHS = [
  'password',
  '*.password',
  'currentPassword',
  '*.currentPassword',
  'newPassword',
  '*.newPassword',
  'temporaryPassword',
  '*.temporaryPassword',
  'passwordHash',
  '*.passwordHash',
  'token',
  '*.token',
  'resetToken',
  '*.resetToken',
  'activationToken',
  '*.activationToken',
  'csrfToken',
  '*.csrfToken',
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
  'req.headers["x-csrf-token"]',
  'headers["x-csrf-token"]',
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
