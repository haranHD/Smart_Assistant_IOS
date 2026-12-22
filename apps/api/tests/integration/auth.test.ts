import type * as Jose from 'jose';
import { it, expect, vi, beforeAll, beforeEach } from 'vitest';
import { randomBytes } from 'node:crypto';
import { SignJWT, generateKeyPair } from 'jose';
import request from 'supertest';
import pino from 'pino';
import { createApp } from '../../src/app';
import { db } from '../../src/modules/planner/repository';
import { digest } from '../../src/modules/auth/session';
import { isolated } from './fixture';

const mock = vi.hoisted(() => ({ key: undefined as CryptoKey | undefined }));
vi.mock('jose', async (original) => ({
  ...(await original<typeof Jose>()),
  createRemoteJWKSet: () => async () => mock.key,
}));
const test = it.runIf(process.env.PLANNER_TEST === '1');
const audience = 'test.' + crypto.randomUUID();
const origin = 'http://localhost:8081';
const client = (environment = 'test') =>
  request(
    createApp({
      environment,
      logger: pino({ level: 'silent' }),
      healthRepository: { pingDatabase: async () => ({ connected: true }) },
      corsOrigins: [origin],
      rateLimitMaxRequests: 500,
      rateLimitWindowMs: 60000,
    }),
  );
let api: ReturnType<typeof client>;
beforeEach(() => {
  api = client();
});
let privateKey: CryptoKey;
const root = '/api/v1/';
const path = root + 'auth/';
beforeAll(async () => {
  if (process.env.PLANNER_TEST !== '1') return;
  isolated();
  process.env.APPLE_DEVELOPMENT_AUDIENCE = audience;
  const keys = await generateKeyPair('RS256');
  mock.key = keys.publicKey;
  privateKey = keys.privateKey;
});
async function nonce() {
  return (await api.post(path + 'nonce').expect(200)).body.nonce;
}
async function token(subject: string, extra: Record<string, unknown> = {}, key = privateKey) {
  return new SignJWT({
    iss: 'https://appleid.apple.com',
    sub: subject,
    aud: audience,
    nonce: await nonce(),
    exp: Math.floor(Date.now() / 1000) + 180,
    ...extra,
  })
    .setIssuedAt()
    .setProtectedHeader({ alg: 'RS256' })
    .sign(key);
}
const apple = (identityToken: string) =>
  api.post(path + 'apple').send({ identityToken, email: 'untrusted@example.org' });
const login = async (subject = crypto.randomUUID()) =>
  (await apple(await token(subject)).expect(200)).body;
const auth = (value: string) => ({ Authorization: 'Bearer ' + value });
it('keeps development login and feature routes out of production', async () => {
  const prod = client('production');
  for (const route of ['auth/development', 'auth/apple', 'tasks', 'voice/transcribe'])
    await prod.post(root + route).expect(404);
});
it('requires sessions for every protected API', async () => {
  for (const route of [
    'tasks',
    'todo',
    'repetitive-tasks',
    'notes',
    'reminders',
    'profile',
    'preferences',
    'voice/health',
    'auth/sessions',
  ])
    await api.get(root + route).expect(401);
  await api.post(root + 'voice/transcribe').expect(401);
});
test('verifies signatures, nonce, issuer, audience, expiry, replay and stable subject', async () => {
  const subject = crypto.randomUUID();
  const email = 'relay@privaterelay.appleid.com';
  const id = await token(subject, { email, email_verified: 'true' });
  const [a, b] = await Promise.all([apple(id), apple(id)]);
  expect([a.status, b.status].sort()).toEqual([200, 401]);
  const userId = (await login(subject)).userId;
  expect(userId).toBe((a.status === 200 ? a : b).body.userId);
  expect(await db.identity.findUnique({ where: { id: userId } })).toMatchObject({
    verifiedEmail: email,
  });
  const other = await apple(
    await token(crypto.randomUUID(), { email, email_verified: true }),
  ).expect(200);
  expect(other.body.userId).not.toBe(userId);
  for (const extra of [{ exp: 1 }, { iss: 'invalid' }, { aud: 'other' }, { nonce: 'wrong' }])
    await apple(await token(subject, extra)).expect(401);
  await apple(await token(subject, {}, (await generateKeyPair('RS256')).privateKey)).expect(401);
});
test('rotation is atomic, reuse invalidates the family, logout invalidates all devices', async () => {
  const subject = crypto.randomUUID();
  const a = await login(subject);
  const second = await login(subject);
  const headers = auth(a.accessToken);
  await api
    .get(path + 'sessions')
    .set(headers)
    .expect(200);
  await api
    .get(path + 'sessions')
    .set(auth(a.accessToken + 'invalid'))
    .expect(401);
  const expired = await new SignJWT({ sid: a.sessionId })
    .setSubject(a.userId)
    .setAudience('smart-note-client')
    .setIssuer('smart-note-api')
    .setExpirationTime(1)
    .setIssuedAt()
    .setProtectedHeader({ alg: 'HS256', typ: 'at+jwt' })
    .sign(Buffer.from(process.env.AUTH_SIGNING_KEY!, 'hex'));
  await api
    .get(path + 'sessions')
    .set(auth(expired))
    .expect(401);
  const refresh = (refreshToken: string) => api.post(path + 'refresh').send({ refreshToken });
  const pair = await Promise.all([refresh(a.refreshToken), refresh(a.refreshToken)]);
  expect(pair.map((x) => x.status).sort()).toEqual([200, 401]);
  const winner = pair.find((x) => x.status === 200)!.body;
  expect(winner.refreshToken).not.toBe(a.refreshToken);
  await refresh(winner.refreshToken).expect(401);
  await api
    .get(path + 'sessions')
    .set(headers)
    .expect(401);
  const third = await login(subject);
  await api
    .post(path + 'logout-all')
    .set(auth(second.accessToken))
    .expect(204);
  await refresh(third.refreshToken).expect(401);
  await api
    .get(path + 'sessions')
    .set(auth(second.accessToken))
    .expect(401);
});
test('isolates records, preferences, linked reminders and sessions', async () => {
  const a = await login(),
    b = await login();
  const first = auth(a.accessToken),
    other = auth(b.accessToken);
  const title = crypto.randomUUID();
  const reminder = {
    title,
    timezone: 'UTC',
    remindAt: new Date(Date.now() + 3600000).toISOString(),
  };
  for (const [route, data] of Object.entries({
    tasks: { title },
    notes: { title, content: title },
    'repetitive-tasks': { title },
    reminders: reminder,
  })) {
    const url = root + route;
    const id = (await api.post(url).set(first).send(data).expect(201)).body.data.id;
    await api
      .get(url + '/' + id)
      .set(other)
      .expect(404);
    await api
      .delete(url + '/' + id)
      .set(other)
      .expect(404);
    await api
      .patch(url + '/' + id)
      .set(other)
      .send({ title: 'new' })
      .expect(404);
    expect((await api.get(url).set(other).expect(200)).body.data).toEqual([]);
    if (route === 'tasks')
      await api
        .post(root + 'reminders')
        .set(other)
        .send({ ...reminder, taskId: id })
        .expect(404);
    if (route === 'repetitive-tasks')
      await api
        .get(url + '/' + id + '/occurrences')
        .set(other)
        .expect(404);
  }
  await api
    .patch(root + 'profile')
    .set(first)
    .send({ displayName: 'Alpha' })
    .expect(200);
  await api
    .patch(root + 'preferences')
    .set(first)
    .send({ notificationsEnabled: false })
    .expect(200);
  expect((await api.get(root + 'profile').set(other)).body.data.displayName).toBeNull();
  expect((await api.get(root + 'preferences').set(other)).body.data.notificationsEnabled).toBe(
    true,
  );
  await api
    .delete(path + 'sessions/' + a.sessionId)
    .set(other)
    .expect(404);
  await api
    .delete(path + 'sessions/' + a.sessionId)
    .set(first)
    .expect(204);
  await api
    .get(root + 'tasks')
    .set(first)
    .expect(401);
});
test('web requires credentials and origin and only returns the refresh credential as a protected cookie', async () => {
  process.env.AUTH_WEB_ORIGIN = origin;
  const code = randomBytes(32).toString('hex');
  process.env.AUTH_TEST_ALPHA_SHA256 = digest(code);
  const headers = { 'X-SNA-Web': '1', Origin: origin };
  const send = (value: string) =>
    api.post(path + 'development').send({ account: 'alpha', code: value });
  await send(code).expect(403);
  await send('invalid').set(headers).expect(401);
  const login = await send(code).set(headers).expect(200);
  expect(login.body.refreshToken).toBeUndefined();
  const cookie = login.headers['set-cookie'][0];
  expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Strict/);
  const next = await api
    .post(path + 'refresh')
    .set(headers)
    .set('Cookie', cookie.split(';')[0])
    .send({ sessionId: login.body.sessionId })
    .expect(200);
  await api
    .post(path + 'logout')
    .set(auth(next.body.accessToken))
    .expect(204);
  await api
    .get(root + 'tasks')
    .set(auth(next.body.accessToken))
    .expect(401);
});

test('rejects idle and absolutely expired sessions', async () => {
  for (const field of ['idleUntil', 'expiresAt']) {
    const account = await login();
    await db.deviceSession.update({
      where: { id: account.sessionId },
      data: { [field]: new Date(0) },
    });
    await api
      .get(root + 'tasks')
      .set(auth(account.accessToken))
      .expect(401);
    await api
      .post(path + 'refresh')
      .send({ refreshToken: account.refreshToken })
      .expect(401);
  }
});

test('single logout with trailing slash preserves another device and revokes both credentials on this one', async () => {
  const id = crypto.randomUUID();
  const first = await login(id),
    second = await login(id);
  await api
    .post(path + 'logout/')
    .set(auth(first.accessToken))
    .expect(204);
  await api
    .post(path + 'refresh')
    .send({ refreshToken: first.refreshToken })
    .expect(401);
  await api
    .get(root + 'tasks')
    .set(auth(first.accessToken))
    .expect(401);
  await api
    .get(root + 'tasks')
    .set(auth(second.accessToken))
    .expect(200);
});
test('rejects signed access tokens with wrong claims or mismatched device owner', async () => {
  const a = await login(),
    b = await login();
  for (const extra of [
    { iss: 'other' },
    { aud: 'other' },
    { sub: b.userId },
    { iat: Math.floor(Date.now() / 1000) - 1000 },
    { exp: undefined },
  ]) {
    const value = await new SignJWT({
      sid: a.sessionId,
      sub: a.userId,
      iss: 'smart-note-api',
      aud: 'smart-note-client',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 120,
      ...extra,
    })
      .setProtectedHeader({ typ: 'at+jwt', alg: 'HS256' })
      .sign(Buffer.from(process.env.AUTH_SIGNING_KEY!, 'hex'));
    await api
      .get(root + 'tasks')
      .set(auth(value))
      .expect(401);
  }
});

test('recovery consumes fresh Apple proof and replaces only the matching session', async () => {
  const subject = crypto.randomUUID(),
    first = await login(subject),
    other = await login(subject);
  const recover = (identityToken: string) =>
    api.post(path + 'apple').send({ identityToken, replaceSessionId: first.sessionId });
  await recover(await token(crypto.randomUUID())).expect(401);
  await api
    .get(root + 'tasks')
    .set(auth(first.accessToken))
    .expect(200);
  const proof = await token(subject);
  const next = await recover(proof).expect(200);
  expect(next.body.userId).toBe(first.userId);
  await recover(proof).expect(401);
  await api
    .get(root + 'tasks')
    .set(auth(first.accessToken))
    .expect(401);
  await api
    .post(path + 'refresh')
    .send({ refreshToken: first.refreshToken })
    .expect(401);
  await api
    .get(root + 'tasks')
    .set(auth(other.accessToken))
    .expect(200);
});
