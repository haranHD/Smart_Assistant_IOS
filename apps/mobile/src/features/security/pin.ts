import { pbkdf2Async } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha2';
import { z } from 'zod';

export function strongPin(pin: string) {
  if (!/^\d{6}$/.test(pin) || new Set(pin).size < 3 || pin.slice(0, 3) === pin.slice(3))
    return false;
  return ![
    '012345678901234',
    '987654321098765',
    '147258369',
    '369258147',
    '159753',
    '753159',
    '121314',
    '112233',
    '332211',
    '123123',
    '654654',
    '258025',
    '123000',
    '000123',
    '123321',
    '123456',
    '696969',
  ].some((pattern) => pattern.includes(pin));
}
export const deriveKey = (pin: string, salt: string) =>
  pbkdf2Async(sha256, pin, salt, { c: 600000, dkLen: 32, asyncTick: 8 });
const recordSchema = z.object({
  version: z.literal(1),
  installation: z.string().length(64),
  userId: z.uuid(),
  sessionId: z.uuid(),
  salt: z.string().length(64),
  sealed: z.string().min(1),
  attempts: z.number().int().min(0).max(10),
  until: z.number().int().nonnegative(),
});
type RecordData = z.infer<typeof recordSchema>;
export type Identity = { userId: string; sessionId: string };
export type Credential = Identity & { refreshToken: string };
export interface Storage {
  marker(): Promise<string | null>;
  setMarker(value: string): Promise<void>;
  read(): Promise<string | null>;
  write(value: string): Promise<void>;
  remove(): Promise<void>;
  random(): Promise<string>;
  seal(key: Uint8Array, token: string, context: string): Promise<string>;
  open(key: Uint8Array, sealed: string, context: string): Promise<string>;
}
const delays = [0, 0, 0, 0, 30, 60, 300, 900, 1800, 0];
export function retrySeconds(record: { until: number }) {
  return Math.max(0, Math.ceil((record.until - Date.now()) / 1000));
}
export class PinVault {
  private key?: Uint8Array;
  private queue = Promise.resolve();
  constructor(
    private storage: Storage,
    private server: string,
  ) {}
  private serial<T>(work: () => Promise<T>) {
    const result = this.queue.then(work);
    this.queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
  private context(r: Identity & { installation: string }) {
    return JSON.stringify(['sna-v1', this.server, r.installation, r.userId, r.sessionId]);
  }
  private async load() {
    const marker = await this.storage.marker();
    if (!marker) {
      this.lock();
      await this.storage.remove();
      await this.storage.setMarker(await this.storage.random());
      return null;
    }
    const raw = await this.storage.read();
    if (raw === null) return null;
    const r = recordSchema.parse(JSON.parse(raw));
    if (marker !== r.installation) {
      this.lock();
      await this.storage.remove();
      return null;
    }
    return r;
  }
  status() {
    return this.serial(async () => {
      const r = await this.load();
      if (!r) return null;
      const { userId, sessionId, attempts, until } = r;
      return { userId, sessionId, attempts, until };
    });
  }
  lock() {
    this.key?.fill(0);
    this.key = undefined;
  }
  clear() {
    return this.serial(async () => {
      this.lock();
      await this.storage.remove();
    });
  }
  private async save(r: RecordData, token: string, key: Uint8Array) {
    const sealed = await this.storage.seal(key, token, this.context(r));
    await this.storage.write(
      JSON.stringify(recordSchema.parse({ ...r, sealed, attempts: 0, until: 0 })),
    );
  }
  enroll(pin: string, confirmation: string, credential: Credential) {
    return this.serial(async () => {
      if (pin !== confirmation || !strongPin(pin)) throw Error('Invalid PIN');
      const old = await this.load();
      if (old && old.userId !== credential.userId) throw Error('Account mismatch');
      const installation = await this.storage.marker();
      if (!installation) throw Error('Installation unavailable');
      const salt = await this.storage.random();
      const key = await deriveKey(pin, salt);
      const { userId, sessionId } = credential;
      // A refresh may have completed while the change screen was open. Rewrap
      // the latest sealed credential under the new PIN in the same serialized job.
      let refreshToken = credential.refreshToken;
      try {
        if (old?.sessionId === sessionId) {
          if (!this.key) throw Error('Current PIN verification required');
          refreshToken = await this.storage.open(this.key, old.sealed, this.context(old));
        }
        await this.save(
          { version: 1, installation, userId, sessionId, salt, attempts: 0, until: 0, sealed: '' },
          refreshToken,
          key,
        );
      } catch (e) {
        key.fill(0);
        throw e;
      }
      this.lock();
      this.key = key;
    });
  }
  verify(pin: string) {
    return this.serial(async (): Promise<Credential | null> => {
      const r = await this.load();
      if (!r || r.attempts >= 10 || retrySeconds(r) || !/^\d{6}$/.test(pin)) return null;
      // Reserve the attempt before doing any work that a process termination could interrupt.
      const attempts = r.attempts + 1;
      await this.storage.write(
        JSON.stringify({ ...r, attempts, until: Date.now() + 1000 * (delays[attempts - 1] ?? 0) }),
      );
      const key = await deriveKey(pin, r.salt);
      let token: string;
      try {
        token = await this.storage.open(key, r.sealed, this.context(r));
      } catch {
        key.fill(0);
        return null;
      }
      try {
        await this.storage.write(JSON.stringify({ ...r, attempts: 0, until: 0 }));
      } catch (e) {
        key.fill(0);
        throw e;
      }
      this.lock();
      this.key = key;
      return { userId: r.userId, sessionId: r.sessionId, refreshToken: token };
    });
  }
  rotate(credential: Credential) {
    return this.serial(async () => {
      const r = await this.load();
      if (!r || !this.key || r.sessionId !== credential.sessionId || r.userId !== credential.userId)
        throw Error('Session changed');
      // A rotation must never reset failed attempts during an in-progress PIN change.
      const sealed = await this.storage.seal(this.key, credential.refreshToken, this.context(r));
      await this.storage.write(JSON.stringify({ ...r, sealed }));
    });
  }
}
