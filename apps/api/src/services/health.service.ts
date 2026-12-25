import { healthResponseSchema, type HealthResponse } from '@jam-atlas/shared';
import { pingDatabase } from '../repositories/health.repository.js';

export async function getHealthStatus(): Promise<HealthResponse> {
  const dbUp = await pingDatabase();

  return healthResponseSchema.parse({
    status: dbUp ? 'ok' : 'degraded',
    service: 'jam-atlas-api',
    timestamp: new Date().toISOString(),
    checks: {
      database: dbUp ? 'up' : 'down',
    },
  });
}
