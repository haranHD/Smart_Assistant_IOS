import { expect, it } from 'vitest';
import { createCipheriv, createDecipheriv, randomBytes, randomUUID, randomInt } from 'node:crypto';
import { PinVault, strongPin, type Storage } from '../src/features/security/pin';

function syntheticPin() {
  let v = '';
  while (!strongPin(v)) v = String(randomInt(100000, 1000000));
  return v;
}
const random = () => randomBytes(32).toString('hex');
const account = () => ({ sessionId: randomUUID(), userId: randomUUID(), refreshToken: random() });
// Node AES-GCM adapter and in-memory storage. Native Keychain is not exercised.
function fixture() {
  let marker: string | null = null,
    record: string | null = null;
  const storage: Storage = {
    async random() {
      return random();
    },
    async marker() {
      return marker;
    },
    async setMarker(v) {
      marker = v;
    },
    async read() {
      return record;
    },
    async write(v) {
      record = v;
    },
    async remove() {
      record = null;
    },
    async seal(key, token, context) {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      cipher.setAAD(Buffer.from(context));
      return Buffer.concat([
        iv,
        cipher.update(token),
        cipher.final(),
        cipher.getAuthTag(),
      ]).toString('base64');
    },
    async open(key, token, context) {
      const raw = Buffer.from(token, 'base64');
      const cipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12));
      cipher.setAAD(Buffer.from(context));
      cipher.setAuthTag(raw.subarray(-16));
      return Buffer.concat([cipher.update(raw.subarray(12, -16)), cipher.final()]).toString();
    },
  };
  return { storage, restart: () => new PinVault(storage, 'https://example.invalid') };
}
it('rejects malformed, repeated and predictable digits and mismatched confirmation', async () => {
  for (const value of [
    '',
    '12345',
    '123456',
    '987654',
    '123123',
    '112233',
    '888888',
    '121212',
    '12345x',
  ])
    expect(strongPin(value)).toBe(false);
  const { storage, restart } = fixture();
  await expect(restart().enroll(syntheticPin(), '', account())).rejects.toThrow();
  expect(await storage.read()).toBeNull();
});
it('verifies a PIN after restart, persists only sealed credentials, rotates and changes PIN', async () => {
  const { storage, restart } = fixture(),
    a = account(),
    pin = syntheticPin();
  let other = syntheticPin();
  while (other === pin) other = syntheticPin();
  const v = restart();
  await v.enroll(pin, pin, a);
  const text = (await storage.read())!;
  expect(text).not.toContain(a.refreshToken);
  expect(Object.keys(JSON.parse(text))).not.toContain('pin');
  const opened = restart();
  expect(await opened.verify(pin)).toEqual(a);
  const rotated = { ...a, refreshToken: random() };
  await opened.rotate(rotated);
  const fresh = restart();
  expect(await fresh.verify(pin)).toEqual(rotated);
  await fresh.enroll(other, other, a);
  expect(await fresh.verify(pin)).toBeNull();
  expect(await fresh.verify(other)).toEqual(rotated);
  await fresh.clear();
  expect(await restart().status()).toBeNull();
  await expect(fresh.rotate(rotated)).rejects.toThrow();
}, 90000);
it('serializes failed attempts, enforces durable cooldowns and stops at ten', async () => {
  const { storage, restart } = fixture(),
    pin = syntheticPin();
  const v = restart();
  await v.enroll(pin, pin, account());
  const record = JSON.parse((await storage.read())!);
  await storage.write(JSON.stringify({ ...record, attempts: 4 }));
  const wrong = '000000';
  expect(await Promise.all([v.verify(wrong), v.verify(wrong)])).toEqual([null, null]);
  const state = await restart().status();
  expect(state?.attempts).toBe(5);
  expect(state!.until).toBeGreaterThan(Date.now());
  expect(await restart().verify(pin)).toBeNull();
  await storage.write(JSON.stringify({ ...record, attempts: 9 }));
  expect(await v.verify(wrong)).toBeNull();
  expect((await restart().status())?.attempts).toBe(10);
  expect(await restart().verify(pin)).toBeNull();
}, 90000);
it('fails closed on unavailable storage, mismatched account, altered identity and reinstall', async () => {
  const { storage, restart } = fixture(),
    pin = syntheticPin();
  const v = restart();
  await v.enroll(pin, pin, account());
  await expect(v.enroll(pin, pin, account())).rejects.toThrow();
  const record = JSON.parse((await storage.read())!);
  await storage.write(JSON.stringify({ ...record, userId: randomUUID() }));
  expect(await restart().verify(pin)).toBeNull();
  await storage.setMarker(random());
  expect(await restart().status()).toBeNull();
  expect(await storage.read()).toBeNull();
  storage.read = async () => {
    throw Error('Keychain unavailable');
  };
  await expect(v.status()).rejects.toThrow();
}, 90000);
