import { bearer, ownerId, isolated } from './fixture';
import pino from 'pino';
import request from 'supertest';
import { createApp } from '../../src/app';
import { PrismaHealthRepository } from '../../src/modules/health/health.repository';
import { it, expect } from 'vitest';
import { db, authenticatedUser } from '../../src/modules/planner/repository';
import { todoPage } from '../../src/modules/planner/todo.service';
import { currentSlot } from '../../src/modules/planner/lifecycle';

const scope = { ownerId };
const test = it.runIf(process.env.PLANNER_TEST === '1');
test(
  'paged To-Do preserves totals, stable duplicate titles, filters and rollover',
  async () =>
    authenticatedUser.run(ownerId, async () => {
      isolated();
      const rollback = new Error('rollback synthetic page fixtures');
      const search = crypto.randomUUID();
      const q = { view: 'page' as const, search, limit: 20, offset: 0 };
      await expect(
        db.$transaction(
          async (tx) => {
            const read = async (extra: Partial<Parameters<typeof todoPage>[1]> = {}) => {
              const page = await todoPage(tx, { ...q, ...extra });
              if (Array.isArray(page)) throw Error('expected paginated result');
              return page;
            };
            const initial = await read();
            const rule = await tx.recurringTask.create({
              data: {
                ...scope,
                title: search,
                continuous: true,
                frequency: 'DAILY',
                startDate: new Date('2020-01-01'),
                timezone: 'Asia/Kolkata',
              },
            });
            const first = await read();
            const again = await read();
            expect(first.items).toHaveLength(1);
            expect(first.items[0]?.id).toBe(again.items[0]?.id);
            const last = await tx.recurringTaskOccurrence.findFirstOrThrow({
              where: { recurringTaskId: rule.id },
            });
            const next = new Date(last.scheduledFor.getTime() + 86400000);
            expect(currentSlot(rule, last, next)?.occurrenceKey).toBe(last.occurrenceKey);
            expect(
              currentSlot(
                rule,
                { ...last, status: 'completed', completedAt: last.scheduledFor },
                next,
              )?.occurrenceKey,
            ).not.toBe(last.occurrenceKey);
            for (const count of [300, 3000]) {
              await tx.task.createMany({
                data: Array.from({ length: count === 300 ? 300 : 2700 }, (_, i) => ({
                  ...scope,
                  title: 'Duplicate',
                  description: search,
                  status: i % 2 ? ('completed' as const) : ('pending' as const),
                  priority: i % 3 ? ('high' as const) : ('low' as const),
                })),
              });
              const a = await read({ sort: 'title' });
              const b = await read({ sort: 'title', offset: 20 });
              expect(a.items).toHaveLength(20);
              expect(a.hasMore).toBe(true);
              expect(new Set([...a.items, ...b.items].map((x) => x.id)).size).toBe(40);
              expect(a.total - initial.total).toBe(count + 1);
              expect(a.completed - initial.completed).toBe(count / 2);
              const end = await read({ offset: count / 2 - 20, status: 'completed' });
              expect(end.items).toHaveLength(20);
              expect(end.hasMore).toBe(false);
              expect(end.items.every((i) => i.status === 'completed')).toBe(true);
              expect(
                (await read({ sort: 'priority' })).items.every((i) => i.priority === 'high'),
              ).toBe(true);
            }
            throw rollback;
          },
          { timeout: 25000 },
        ),
      ).rejects.toThrow(rollback.message);
    }),
  30000,
);

test('parallel disjoint searches do not block on unrelated owner schedules', async () =>
  authenticatedUser.run(ownerId, async () => {
    isolated();
    const row = await db.recurringTask.create({
      data: {
        ownerId,
        title: crypto.randomUUID(),
        frequency: 'DAILY',
        startDate: new Date(),
        timezone: 'UTC',
      },
    });
    await db.$transaction(async (holder) => {
      await holder.$queryRaw`SELECT id FROM recurring_tasks WHERE id=${row.id}::uuid FOR UPDATE`;
      await Promise.all(
        [0, 1].map(() =>
          db.$transaction(async (tx) => {
            await tx.$executeRaw`SET LOCAL lock_timeout='500ms'`;
            const result = await todoPage(tx, {
              search: crypto.randomUUID(),
              limit: 1,
              offset: 0,
              view: 'page',
            });
            expect(result).toMatchObject({ items: [] });
          }),
        ),
      );
    });
    await db.recurringTask.delete({ where: { id: row.id } });
  }));

test('GET pages are opt-in and validate query options', async () => {
  const client = request.agent(
    createApp({
      logger: pino({ level: 'silent' }),
      healthRepository: new PrismaHealthRepository(db),
      environment: 'test',
      corsOrigins: [],
      rateLimitWindowMs: 60000,
      rateLimitMaxRequests: 500,
    }),
  );
  client.set('Authorization', await bearer());
  const search = crypto.randomUUID();
  for (const [path, filter] of [
    ['tasks', 'all'],
    ['notes', 'pinned'],
    ['reminders', 'disabled'],
    ['repetitive-tasks', 'active'],
    ['todo', 'all'],
  ]) {
    const url = '/api/v1/' + path;
    const legacy = await client.get(url).query({ search }).expect(200);
    expect(legacy.body.data).toEqual([]);
    const result = await client
      .get(url)
      .query({ view: 'page', limit: 20, search, filter })
      .expect(200);
    expect(result.body.data).toMatchObject({ items: [], hasMore: false });
  }
  await client.get('/api/v1/todo').query({ view: 'page', limit: 101 }).expect(400);
  await client.get('/api/v1/todo').query({ view: 'page', sort: 'invalid' }).expect(400);
});
