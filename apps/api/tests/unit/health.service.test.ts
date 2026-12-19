import { describe, expect, it } from 'vitest';
import { HealthService } from '../../src/modules/health/health.service';
import type { HealthRepository } from '../../src/modules/health/health.types';

describe('HealthService', () => {
  it('returns liveness metadata', () => {
    const repo: HealthRepository = {
      pingDatabase: async () => ({ connected: true, latencyMs: 1 }),
    };
    const service = new HealthService(repo, 'test');
    const result = service.getLiveness();

    expect(result.status).toBe('ok');
    expect(result.service).toBe('smart-note-assistant-api');
    expect(result.environment).toBe('test');
    expect(result.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });

  it('reports ready when database ping succeeds', async () => {
    const repo: HealthRepository = {
      pingDatabase: async () => ({ connected: true, latencyMs: 4 }),
    };
    const service = new HealthService(repo, 'test');
    const result = await service.getReadiness();

    expect(result.ready).toBe(true);
    expect(result.payload.status).toBe('ok');
    expect(result.payload.checks.database.status).toBe('connected');
    expect(result.payload.checks.database.latencyMs).toBe(4);
  });

  it('reports not ready when database ping fails', async () => {
    const repo: HealthRepository = {
      pingDatabase: async () => ({
        connected: false,
        latencyMs: 12,
        message: 'PostgreSQL database is unreachable',
      }),
    };
    const service = new HealthService(repo, 'test');
    const result = await service.getReadiness();

    expect(result.ready).toBe(false);
    expect(result.payload.status).toBe('error');
    expect(result.payload.checks.database.status).toBe('disconnected');
  });
});
