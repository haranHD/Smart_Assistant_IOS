import type * as Repository from '../../src/modules/planner/repository';
import { it, vi, expect } from 'vitest';
import pino from 'pino';
import request from 'supertest';
import { createApp } from '../../src/app';
import { db, scope } from '../../src/modules/planner/repository';
import { API_ROUTES } from '@smart-note/contracts';
vi.mock('../../src/modules/planner/repository', async (importOriginal) => {
  const real = await importOriginal<typeof Repository>();
  return { ...real, scope: { ownerId: 'account-test-' + crypto.randomUUID() } };
});
const client = (environment = 'test') =>
  request(
    createApp({
      environment,
      logger: pino({ level: 'silent' }),
      healthRepository: { pingDatabase: async () => ({ connected: true, latencyMs: 1 }) },
      corsOrigins: [],
      rateLimitMaxRequests: 100,
      rateLimitWindowMs: 60000,
    }),
  );
const { PROFILE, PREFERENCES } = API_ROUTES;
it('rejects owner reassignment, blank names, invalid email, language and empty writes', async () => {
  for (const body of [
    { ownerId: 'other' },
    { displayName: ' ' },
    { displayName: 'a'.repeat(101) },
    { email: 'invalid' },
    { language: 'fr' },
    {},
  ])
    await client().patch(PROFILE).send(body).expect(400);
  for (const body of [
    { ownerId: 'other' },
    { notificationsEnabled: 'no' },
    { defaultPriority: 'bad' },
    {},
  ])
    await client().patch(PREFERENCES).send(body).expect(400);
  await client('production').get(PROFILE).expect(404);
});
it.runIf(process.env.PLANNER_TEST === '1')(
  'persists a Unicode profile and shared preferences across new app instances',
  async () => {
    expect(scope.ownerId).toMatch(/^account-test-/);
    try {
      const first = client();
      expect((await first.get(PROFILE).expect(200)).body.data.displayName).toBeNull();
      await first.patch(PROFILE).send({ language: 'ta' }).expect(400);
      const name = '\u0ba4\u0bae\u0bbf\u0bb4\u0bcd';
      await first
        .patch(PROFILE)
        .send({ displayName: name, language: 'ta', email: 'test@example.org' })
        .expect(200);
      expect((await first.get(PREFERENCES)).body.data.language).toBe('ta');
      const settings = {
        defaultFilter: 'pending',
        defaultPriority: 'high',
        taskSort: 'title',
        notificationsEnabled: false,
        language: 'en',
      };
      await first.patch(PREFERENCES).send(settings).expect(200);
      await db.$disconnect();
      const next = client();
      expect((await next.get(PREFERENCES).expect(200)).body.data).toEqual(settings);
      expect((await next.get(PROFILE).expect(200)).body.data).toEqual({
        displayName: name,
        email: 'test@example.org',
        language: 'en',
      });
      await next
        .patch(PROFILE)
        .send({ email: null, displayName: name + ' A' })
        .expect(200);
      expect((await next.get(PROFILE)).body.data.email).toBeNull();
      expect(await db.userPreference.count({ where: scope })).toBe(1);
    } finally {
      await db.userPreference.deleteMany({ where: scope });
    }
  },
);
