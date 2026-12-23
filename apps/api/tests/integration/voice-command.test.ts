import { bearer, ownerId } from './fixture';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import pino from 'pino';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { PrismaHealthRepository } from '../../src/modules/health/health.repository';
import { db, authenticatedUser } from '../../src/modules/planner/repository';
import { dispatch } from '../../src/modules/voice-assistant/execute';
import { parseCommand } from '../../src/modules/voice-assistant/commands';
const test = it.runIf(process.env.PLANNER_TEST === '1');
const client = request(
  createApp({
    logger: pino({ level: 'silent' }),
    healthRepository: new PrismaHealthRepository(db),
    environment: 'test',
    corsOrigins: [],
    rateLimitWindowMs: 60000,
    rateLimitMaxRequests: 500,
  }),
);
const url = '/api/v1/voice/command';
const payload = (text: string) => ({
  text,
  requestId: crypto.randomUUID(),
  action: 'run' as const,
  timezone: 'Asia/Kolkata',
});
it.runIf(process.env.PLANNER_TEST === '1' && process.env.LOCAL_VOICE_PROBE === '1')(
  'benchmarks parsing and committed command transactions without cloud calls',
  async () => {
    const account = crypto.randomUUID();
    await bearer(account);
    const session = await db.deviceSession.findFirstOrThrow({ where: { userId: account } });
    const samples = [
      'Create task sample',
      'Daily morning exercise task add pannu',
      'Note add pannu, client meeting completed',
      'Naalaiku morning 8 manikku meeting reminder set pannu',
    ];
    const times: number[] = [];
    const parsing: number[] = [];
    for (let i = 0; i < 20; i++) {
      const input = payload(samples[i % samples.length]!);
      const begin = performance.now();
      const parsed = parseCommand(input.text, input.timezone);
      parsing.push(performance.now() - begin);
      const start = performance.now();
      const result = await authenticatedUser.run(account, () =>
        dispatch(input, session.id, () => false),
      );
      times.push(performance.now() - start);
      expect(result.state).toBe('saved');
      expect(result.intent).toBe(parsed.intent);
    }
    const median = (values: number[]) => {
      values.sort((a, b) => a - b);
      return (values[9]! + values[10]!) / 2;
    };
    console.log(
      'Benchmark medians ms: parser, transactional dispatch',
      median(parsing),
      median(times),
    );
  },
);
it.runIf(process.env.PLANNER_TEST === '1' && process.env.LOCAL_VOICE_PROBE === '1')(
  'local synthetic audio to persisted task',
  async () => {
    const account = crypto.randomUUID();
    const auth = await bearer(account);
    const cwd = resolve('../../services/speech-engine');
    const result = JSON.parse(
      execFileSync(resolve(cwd, '.venv/Scripts/python.exe'), ['-m', 'tests.command_probe'], {
        cwd,
        encoding: 'utf8',
        timeout: 90000,
      }).trim(),
    );
    const start = performance.now();
    const res = await client
      .post(url)
      .set('Authorization', auth)
      .send(payload(result.text))
      .expect(200);
    const ms = performance.now() - start;
    expect(res.body.data.state).toBe('saved');
    const row = await db.task.findFirstOrThrow({ where: { ownerId: account } });
    expect(row.title.toLowerCase()).toBe('call kumar');
    console.log('Synthetic worker ms, authenticated command ms', result.ms, ms);
  },
  100000,
);
test('authenticated execution matrix with serial retries, confirmation, undo and isolation', async () => {
  const auth = await bearer();
  const other = await bearer(crypto.randomUUID());
  const post = (body: unknown, token = auth) =>
    client
      .post(url)
      .set('Authorization', token)
      .send(body as object);
  const times: number[] = [];
  async function command(text: string, state: string) {
    const body = payload(text);
    const start = performance.now();
    const res = await post(body).expect(200);
    times.push(performance.now() - start);
    expect(res.body.data.state, text).toBe(state);
    return { ...res.body.data, requestId: body.requestId };
  }
  await client.post(url).send(payload('Add task milk')).expect(401);
  await post({ ...payload('add task tea'), ownerId }).expect(400);
  const create = payload('Kumar ku call pannanum, task add pannu.');
  const both = await Promise.all([post(create), post(create)]);
  expect(both.map((r) => r.body.data?.state)).toEqual(['saved', 'saved']);
  expect(await db.task.count({ where: { ownerId } })).toBe(1);
  expect((await command('Innaiku pending tasks enna?', 'results')).items).toContain('Call Kumar');
  await command('Complete task Call Kumar', 'updated');
  expect((await command('Show completed tasks', 'results')).items).toContain('Call Kumar');
  await command('Reopen task Call Kumar', 'updated');
  await command('Rename task Call Kumar to milk', 'updated');
  expect((await command('Search tasks milk', 'results')).items).toContain('milk');
  const daily = await command('Daily morning exercise task add pannu', 'saved');
  expect(
    await db.recurringTask.count({ where: { ownerId, continuous: true, title: 'exercise' } }),
  ).toBe(1);
  await command('Complete task exercise', 'updated');
  await command('Reopen task exercise', 'updated');
  expect((await post({ action: 'undo', requestId: daily.requestId })).body.data.state).toBe(
    'undone',
  );
  await command('Note add pannu, client meeting completed.', 'saved');
  expect((await command('Find notes meeting', 'results')).items).toContain(
    'client meeting completed',
  );
  expect((await command('Read note client meeting completed', 'results')).items).toContain(
    'client meeting completed',
  );
  expect(
    (await post(payload('Read note client meeting completed'), other)).body.data.items,
  ).toEqual([]);
  await command('Naalaiku morning 8 manikku meeting reminder set pannu', 'saved');
  await command('Update reminder meeting to tomorrow 9 AM', 'updated');
  expect((await command('List reminders', 'results')).items[0]).toContain('meeting');
  for (const phrase of [
    'delete note client meeting completed',
    'delete reminder meeting',
    'delete task milk',
  ]) {
    const deletion = await command(phrase, 'confirm');
    const confirm = { action: 'confirm', requestId: deletion.requestId };
    expect((await post(confirm, other)).body.data.state).toBe('clarify');
    expect((await post(confirm)).body.data.state).toBe('deleted');
  }
  expect(await db.task.count({ where: { ownerId } })).toBe(0);
  expect(await db.note.count({ where: { ownerId } })).toBe(0);
  expect(await db.reminder.count({ where: { ownerId } })).toBe(0);
  console.log(
    'HTTP matrix count, median ms, max ms',
    times.length,
    times.sort((a, b) => a - b)[Math.floor(times.length / 2)],
    Math.max(...times),
  );
}, 30000);
test('ambiguous targets, rollback and stale sessions', async () => {
  const ownerId = crypto.randomUUID();
  const auth = await bearer(ownerId);
  const session = await db.deviceSession.findFirstOrThrow({
    where: { userId: ownerId },
    orderBy: { createdAt: 'desc' },
  });
  const send = (text: string) => client.post(url).set('Authorization', auth).send(payload(text));
  await db.task.createMany({
    data: [
      { ownerId, title: 'duplicate' },
      { ownerId, title: 'duplicate' },
    ],
  });
  for (const text of [
    'delete task duplicate',
    'complete task duplicate',
    'add task',
    'set reminder tomorrow 8 meeting',
    'delete all tasks',
    'do not add task milk',
  ]) {
    const res = await send(text).expect(200);
    expect(res.body.data.state).toBe('clarify');
  }
  let checks = 0;
  await expect(
    authenticatedUser.run(ownerId, () =>
      dispatch(payload('add task stale'), session.id, () => ++checks > 1),
    ),
  ).rejects.toThrow();
  expect(await db.task.count({ where: { ownerId, title: 'stale' } })).toBe(0);
  const spy = vi.spyOn(db, '$transaction').mockRejectedValueOnce(Error('simulated failure'));
  try {
    await send('add task broken').expect(500);
  } finally {
    spy.mockRestore();
  }
  expect(await db.task.count({ where: { ownerId, title: 'broken' } })).toBe(0);
});
test('versioned undo and deletion reject stale or forged actions', async () => {
  const account = crypto.randomUUID();
  const auth = await bearer(account);
  const send = (body: object) => client.post(url).set('Authorization', auth).send(body);
  const body = payload('Create task milk');
  await send(body).expect(200);
  const task = await db.task.findFirstOrThrow({ where: { ownerId: account } });
  expect((await send({ ...body, text: 'Create task coffee' })).body.data.state).toBe('clarify');
  expect((await send({ action: 'confirm', requestId: body.requestId })).body.data.state).toBe(
    'clarify',
  );
  const deletion = payload('Delete task milk');
  expect((await send(deletion)).body.data.state).toBe('confirm');
  await db.task.update({ where: { id: task.id }, data: { title: 'tea' } });
  for (const attempt of [
    { action: 'confirm', requestId: deletion.requestId },
    { action: 'undo', requestId: body.requestId },
  ])
    expect((await send(attempt)).body.data.state).toBe('clarify');
  expect(await db.task.count({ where: { ownerId: account, title: 'tea' } })).toBe(1);
  for (const text of ['Add task lunch', 'Add note lunch', 'Set reminder lunch tomorrow at 8 AM']) {
    const create = payload(text);
    expect((await send(create)).body.data.state).toBe('saved');
    const undo = { action: 'undo', requestId: create.requestId };
    expect((await send(undo)).body.data.state).toBe('undone');
    expect((await send(undo)).body.data.state).toBe('undone');
    expect((await send(create)).body.data.state).toBe('undone');
  }
  expect(await db.note.count({ where: { ownerId: account } })).toBe(0);
  expect(await db.reminder.count({ where: { ownerId: account } })).toBe(0);
  expect(await db.task.count({ where: { ownerId: account } })).toBe(1);
  await db.deviceSession.updateMany({
    where: { userId: account },
    data: { revokedAt: new Date() },
  });
  await send(payload('Add task revoked')).expect(401);
});
