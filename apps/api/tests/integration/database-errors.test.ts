import express from 'express';
import pino from 'pino';
import request from 'supertest';
import { it, expect } from 'vitest';
import { createErrorHandler } from '../../src/common/middleware/error-handler';
it.each([
  ['P2000', 400],
  ['P2011', 400],
  ['P2025', 404],
  ['P2002', 409],
  ['P2003', 409],
  ['P2034', 409],
  ['P1001', 503],
  ['P2024', 503],
  ['P9999', 500],
] as const)('sanitizes %s as %i', async (code, status) => {
  const app = express();
  app.get('/', () => {
    throw Object.assign(new Error('sensitive detail'), {
      name: 'PrismaClientKnownRequestError',
      code,
    });
  });
  app.use(createErrorHandler(pino({ level: 'silent' })));
  const response = await request(app).get('/').expect(status);
  expect(response.text).not.toContain('sensitive detail');
  expect(response.body.success).toBe(false);
});
