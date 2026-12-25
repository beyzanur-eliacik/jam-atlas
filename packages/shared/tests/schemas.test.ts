import { describe, expect, it } from 'vitest';
import { healthResponseSchema, sampleEchoJobSchema } from '../src/index.js';

describe('@jam-atlas/shared semalari', () => {
  it('gecerli health yanitini dogrular', () => {
    const parsed = healthResponseSchema.parse({
      status: 'ok',
      service: 'jam-atlas-api',
      timestamp: new Date().toISOString(),
      checks: { database: 'up' },
    });
    expect(parsed.checks.database).toBe('up');
  });

  it('gecersiz echo is yukunu reddeder', () => {
    const result = sampleEchoJobSchema.safeParse({
      requestId: '',
      message: 'merhaba',
      createdAt: 'not-a-date',
    });
    expect(result.success).toBe(false);
  });
});
