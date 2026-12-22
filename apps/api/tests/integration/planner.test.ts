import { beforeEach } from 'vitest';
import { bearer } from './fixture';
import pino from 'pino';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { PrismaHealthRepository } from '../../src/modules/health/health.repository';
import { db } from '../../src/modules/planner/repository';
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
const test = it.runIf(process.env.PLANNER_TEST === '1');
beforeEach(async () => {
  if (process.env.PLANNER_TEST === '1') client.set('Authorization', await bearer());
});
const prefix = '/api/v1/';
test('tasks persist, filter, restore and delete', async () => {
  await client.get(prefix + 'health/ready').expect(200);
  const url = prefix + 'tasks';
  const title = crypto.randomUUID();
  const {
    body: { data },
  } = await client.post(url).send({ title }).expect(201);
  const item = url + '/' + data.id;
  try {
    await client.get(item).expect(200);
    await client.patch(item).send({ priority: 'high' }).expect(200);
    await client
      .patch(item + '/status')
      .send({ status: 'completed' })
      .expect(200);
    expect(
      (await client.get(url).query({ status: 'completed', search: title })).body.data,
    ).toHaveLength(1);
    expect(
      (await client.patch(item + '/status').send({ status: 'pending' })).body.data.completedAt,
    ).toBeNull();
  } finally {
    await client.delete(item).expect(200);
  }
  await client.get(item).expect(404);
});
test('recurrence stays unique and keeps history', async () => {
  const url = prefix + 'repetitive-tasks';
  for (const frequency of ['DAILY', 'WEEKLY', 'MONTHLY']) {
    const title = crypto.randomUUID();
    const {
      body: { data },
    } = await client
      .post(url)
      .send({ title, frequency, startDate: new Date().toISOString().slice(0, 10), timezone: 'UTC' })
      .expect(201);
    const item = url + '/' + data.id;
    try {
      const load = () =>
        client
          .get(prefix + 'todo')
          .query({ search: title })
          .expect(200);
      const [a, b] = await Promise.all([load(), load()]);
      const row = a.body.data[0];
      expect(b.body.data[0].id).toBe(row.id);
      await client
        .patch(item + '/occurrences/' + row.id + '/status')
        .send({ status: 'completed' })
        .expect(200);
      expect((await load()).body.data[0].status).toBe('completed');
      await client
        .patch(item + '/status')
        .send({ isPaused: true })
        .expect(200);
      expect((await load()).body.data).toHaveLength(0);
      await client
        .patch(item + '/status')
        .send({ isPaused: false })
        .expect(200);
      await client.patch(item).send({ interval: 2 }).expect(200);
      expect((await client.get(item + '/occurrences')).body.data).toHaveLength(1);
    } finally {
      await client.delete(item).expect(200);
      await db.recurringTask.deleteMany({
        where: { id: data.id, title, deletedAt: { not: null } },
      });
    }
  }
});

test('long bilingual notes round trip, pin and search', async () => {
  const url = prefix + 'notes';
  const title = crypto.randomUUID();
  const content = ('\u0ba4\u0bae\u0bbf\u0bb4\u0bcd English ' + title).repeat(1500);
  const {
    body: { data },
  } = await client.post(url).send({ title, content }).expect(201);
  const item = url + '/' + data.id;
  try {
    await client.patch(item).send({ title: 'changed' }).expect(200);
    expect((await client.get(url).query({ search: title })).body.data[0].content).toBe(content);
    for (const isPinned of [true, false])
      expect((await client.patch(item + '/pin').send({ isPinned })).body.data.isPinned).toBe(
        isPinned,
      );
  } finally {
    await client.delete(item).expect(200);
  }
});

test('reminder links, changes, status and cascade', async () => {
  const url = prefix + 'reminders';
  const data = {
    title: 'test',
    timezone: 'UTC',
    remindAt: new Date(Date.now() + 3600000).toISOString(),
  };
  await client
    .post(url)
    .send({ ...data, taskId: crypto.randomUUID() })
    .expect(404);
  const task = (await client.post(prefix + 'tasks').send({ title: 'linked' })).body.data;
  try {
    const id = (
      await client
        .post(url)
        .send({ ...data, taskId: task.id })
        .expect(201)
    ).body.data.id;
    const item = url + '/' + id;
    await client.patch(item).send({ isRecurring: true }).expect(200);
    for (const isEnabled of [false, true])
      await client
        .patch(item + '/status')
        .send({ isEnabled })
        .expect(200);
    await client.delete(prefix + 'tasks/' + task.id).expect(200);
    await client.get(item).expect(404);
  } finally {
    await db.task.deleteMany({ where: { id: task.id } });
  }
  const standalone = await client.post(url).send(data).expect(201);
  await client.delete(url + '/' + standalone.body.data.id).expect(200);
});

test('validates fields, ownership and recurring reminder relationships', async () => {
  await client
    .post(prefix + 'tasks')
    .send({ title: ' ', ownerId: 'other' })
    .expect(400);
  await client
    .post(prefix + 'tasks')
    .send({ title: 'test', ownerId: 'other' })
    .expect(400);
  const rule = await client
    .post(prefix + 'repetitive-tasks')
    .send({
      frequency: 'CUSTOM',
      interval: 2,
      title: 'link test',
      startDate: '2026-01-01',
      timezone: 'UTC',
    })
    .expect(201);
  const recurringTaskId = rule.body.data.id;
  try {
    const body = {
      title: 'alert',
      recurringTaskId,
      timezone: 'UTC',
      isRecurring: true,
      remindAt: new Date().toISOString(),
    };
    await client
      .post(prefix + 'reminders')
      .send({ ...body, taskId: crypto.randomUUID() })
      .expect(400);
    const response = await client
      .post(prefix + 'reminders')
      .send(body)
      .expect(201);
    expect(response.body.data.targetType).toBe('RECURRING_TASK');
    await client.delete(prefix + 'repetitive-tasks/' + recurringTaskId).expect(200);
    await client.get(prefix + 'reminders/' + response.body.data.id).expect(404);
  } finally {
    await db.recurringTask.deleteMany({ where: { id: recurringTaskId } });
  }
});

test('continuous tasks carry one pending row, then reset at Kolkata midnight across reconnects', async () => {
  const search = crypto.randomUUID();
  const rules = prefix + 'repetitive-tasks';
  const tasks = prefix + 'tasks';
  const rows = async (path = prefix + 'todo') =>
    (await client.get(path).query({ search }).expect(200)).body.data;
  const clock = async (time: string) => {
    vi.setSystemTime(new Date(time));
    client.set('Authorization', await bearer());
  };
  const normalTitle = search + ' once';
  const title = search + ' daily';
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    await clock('2026-01-01T18:29:00Z');
    const normal = (await client.post(tasks).send({ title: normalTitle }).expect(201)).body.data;
    const task = tasks + '/' + normal.id;
    expect(await rows(rules)).toEqual([]);
    const rule = (await client.post(rules).send({ title, timezone: 'Asia/Kolkata' }).expect(201))
      .body.data;
    expect(rule).toMatchObject({
      continuous: true,
      frequency: 'DAILY',
      endDate: null,
      isPaused: false,
    });
    const parent = rules + '/' + rule.id;
    const history = parent + '/occurrences';
    const first = (await client.get(history).expect(200)).body.data[0];
    expect(first.occurrenceKey).toBe('2026-01-01');
    const status = history + '/' + first.id + '/status';
    expect(await rows(rules)).toMatchObject([{ id: rule.id }]);
    expect(await rows(tasks)).toMatchObject([{ id: normal.id }]);
    await client.patch(parent).send({ priority: 'high' }).expect(200);
    for (const time of ['2026-01-01T18:29:59Z', '2026-01-01T18:30:00Z', '2026-01-14T18:29:59Z']) {
      await clock(time);
      const items = await rows();
      expect(items).toHaveLength(2);
      expect(items).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ source: 'task', sourceId: normal.id, status: 'pending' }),
          expect.objectContaining({
            source: 'occurrence',
            id: first.id,
            sourceId: rule.id,
            status: 'pending',
            priority: 'high',
          }),
        ]),
      );
    }
    await client
      .patch(task + '/status')
      .send({ status: 'completed' })
      .expect(200);
    for (const next of ['completed', 'pending', 'completed']) {
      await client.patch(status).send({ status: next }).expect(200);
      expect(await rows()).toContainEqual(expect.objectContaining({ id: first.id, status: next }));
    }
    expect(await rows(rules)).toMatchObject([{ isPaused: false }]);
    await db.$disconnect();
    await clock('2026-01-14T18:30:00Z');
    const reads = await Promise.all(Array.from({ length: 6 }, () => rows()));
    for (const result of reads) {
      expect(result).toEqual(reads[0]);
      expect(result).toHaveLength(2);
      expect(result).toContainEqual(
        expect.objectContaining({ id: normal.id, status: 'completed' }),
      );
      expect(result).toContainEqual(
        expect.objectContaining({
          sourceId: rule.id,
          status: 'pending',
          occurrenceKey: '2026-01-15',
        }),
      );
    }
    await client.patch(status).send({ status: 'pending' }).expect(409);
    const past = (await client.get(history).expect(200)).body.data;
    expect(past).toMatchObject([{ status: 'pending' }, { id: first.id, status: 'completed' }]);
    await client
      .patch(history + '/' + past[0].id + '/status')
      .send({ status: 'completed' })
      .expect(200);
    await clock('2026-04-30T10:00:00Z');
    expect(await rows()).toContainEqual(
      expect.objectContaining({
        sourceId: rule.id,
        status: 'pending',
        occurrenceKey: '2026-04-30',
      }),
    );
    expect(await rows()).toContainEqual(
      expect.objectContaining({ id: normal.id, status: 'completed' }),
    );
    await client
      .patch(task + '/status')
      .send({ status: 'pending' })
      .expect(200);
    expect(await rows()).toContainEqual(
      expect.objectContaining({ id: normal.id, status: 'pending' }),
    );
    await client.delete(task).expect(200);
    expect(await rows()).toHaveLength(1);
    await client.delete(parent).expect(200);
    await client.get(parent).expect(404);
    await client.patch(status).send({ status: 'pending' }).expect(404);
    await clock('2026-06-10T00:00:00Z');
    expect(await rows()).toEqual([]);
    expect(await rows(rules)).toEqual([]);
    expect(await db.recurringTaskOccurrence.count({ where: { recurringTaskId: rule.id } })).toBe(3);
    expect(
      await db.recurringTaskOccurrence.count({
        where: { recurringTaskId: rule.id, status: 'completed' },
      }),
    ).toBe(2);
  } finally {
    vi.useRealTimers();
    await db.task.deleteMany({ where: { title: normalTitle } });
    await db.recurringTask.deleteMany({ where: { title } });
  }
}, 30000);
