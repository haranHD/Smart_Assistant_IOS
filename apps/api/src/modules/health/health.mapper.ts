import type { HealthCheckPayload, ReadinessCheckPayload } from '@smart-note/contracts';
import type { DatabasePingResult } from './health.types';

export function mapLivenessPayload(input: {
  service: string;
  version: string;
  environment: string;
  uptimeSeconds: number;
}): HealthCheckPayload {
  return {
    status: 'ok',
    service: input.service,
    version: input.version,
    environment: input.environment,
    uptimeSeconds: Number(input.uptimeSeconds.toFixed(2)),
    timestamp: new Date().toISOString(),
  };
}

export function mapReadinessPayload(input: {
  service: string;
  database: DatabasePingResult;
}): ReadinessCheckPayload {
  return {
    status: input.database.connected ? 'ok' : 'error',
    service: input.service,
    timestamp: new Date().toISOString(),
    checks: {
      database: {
        status: input.database.connected ? 'connected' : 'disconnected',
        latencyMs: input.database.latencyMs,
        message: input.database.message,
      },
    },
  };
}
