import pino from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { API_ROUTES, ERROR_CODES } from '@smart-note/contracts';
import { createApp } from '../../src/app';
import type { HealthRepository } from '../../src/modules/health/health.types';

function buildTestApp(healthRepository: HealthRepository, limit = 100) {
  return createApp({
    logger: pino({ level: 'silent' }),
    healthRepository,
    environment: 'test',
    corsOrigins: ['http://localhost:8081'],
    rateLimitWindowMs: 60_000,
    rateLimitMaxRequests: limit,
  });
}

describe('Health API integration', () => {
  it('GET /api/v1/health returns 200 OK', async () => {
    const app = buildTestApp({
      pingDatabase: async () => ({ connected: true, latencyMs: 2 }),
    });

    const response = await request(app).get(API_ROUTES.HEALTH);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.service).toBe('smart-note-assistant-api');
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('GET /api/v1/health/ready returns 200 when PostgreSQL is reachable', async () => {
    const app = buildTestApp({
      pingDatabase: async () => ({ connected: true, latencyMs: 3 }),
    });

    const response = await request(app).get(API_ROUTES.HEALTH_READY);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.checks.database.status).toBe('connected');
  });

  it('GET /api/v1/health/ready returns 503 when PostgreSQL is unreachable', async () => {
    const app = buildTestApp({
      pingDatabase: async () => ({
        connected: false,
        latencyMs: 5,
        message: 'PostgreSQL database is unreachable',
      }),
    });

    const response = await request(app).get(API_ROUTES.HEALTH_READY);

    expect(response.status).toBe(503);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('error');
    expect(response.body.data.checks.database.status).toBe('disconnected');
  });

  it('returns standardized 404 JSON for unknown routes', async () => {
    const app = buildTestApp({
      pingDatabase: async () => ({ connected: true }),
    });

    const response = await request(app).get('/api/v1/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe(ERROR_CODES.NOT_FOUND);
  });
});

it('isolates bounded probe traffic from the planner budget', async () => {
  const agent = request(
    buildTestApp({ pingDatabase: async () => ({ connected: true, latencyMs: 1 }) }, 2),
  );
  for (let i = 0; i < 2; i++) await agent.get('/api/v1/tasks/not-a-uuid').expect(400);
  await agent.get('/api/v1/tasks/not-a-uuid').expect(429);
  await agent.get(API_ROUTES.HEALTH_READY).expect(200);
  await agent.get(API_ROUTES.HEALTH).expect(200);
  await agent.get(API_ROUTES.HEALTH_READY).expect(429);
});
