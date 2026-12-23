import { randomUUID } from 'node:crypto';
import { beforeEach, expect, it, vi } from 'vitest';
const f = vi.hoisted(() => ({
  post: vi.fn(),
  vault: {
    lock: vi.fn(),
    status: vi.fn(),
    clear: vi.fn(),
    verify: vi.fn(),
    rotate: vi.fn(),
    enroll: vi.fn(),
  },
}));
vi.mock('@/features/security/vault', () => ({ vault: f.vault }));
vi.mock('axios', () => ({
  default: {
    create: () => ({ post: f.post, interceptors: { request: { use: vi.fn() } } }),
    isAxiosError: () => true,
  },
}));
import {
  boot,
  signIn,
  finishPin,
  unlock,
  useSession,
  current,
  forget,
  renew,
  changePin,
  checkCurrent,
  recover,
} from '../src/services/api/session';
const session = () => ({
  userId: randomUUID(),
  sessionId: randomUUID(),
  accessToken: randomUUID(),
  refreshToken: randomUUID(),
});
beforeEach(async () => {
  await forget();
  vi.resetAllMocks();
  useSession.setState({ step: 'boot' });
});
it('stages fresh authentication until local enrollment succeeds and clears on logout', async () => {
  const s = session();
  f.post.mockResolvedValueOnce({ data: s });
  await signIn(randomUUID());
  expect(current()).toBeUndefined();
  f.vault.enroll.mockRejectedValueOnce(Error('unavailable'));
  await expect(finishPin('', '')).rejects.toThrow();
  expect(current()).toBeUndefined();
  await finishPin('', '');
  expect(current()).toEqual(s);
  changePin();
  await expect(finishPin('', '')).rejects.toThrow();
  f.vault.verify.mockResolvedValueOnce(s);
  expect(await checkCurrent('')).toBe(true);
  await finishPin('', '');
  expect(useSession.getState().step).toBe('ready');
  await forget();
  expect(f.vault.clear).toHaveBeenCalledOnce();
  expect(current()).toBeUndefined();
});
it('does not unlock before server refresh and durable rotation', async () => {
  const s = session();
  f.vault.status.mockResolvedValue(s);
  await boot();
  expect(useSession.getState().step).toBe('unlock');
  f.vault.verify.mockResolvedValueOnce(null);
  expect(await unlock('')).toBe(false);
  expect(f.post).not.toHaveBeenCalled();
  f.vault.verify.mockResolvedValue(s);
  f.post.mockRejectedValueOnce(Error('offline'));
  await expect(unlock('')).rejects.toThrow();
  expect(current()).toBeUndefined();
  f.post.mockResolvedValueOnce({ data: session() });
  await expect(unlock('')).rejects.toThrow();
  expect(current()).toBeUndefined();
  const next = { ...s, refreshToken: randomUUID() };
  f.post.mockResolvedValueOnce({ data: next });
  await unlock('');
  expect(f.vault.rotate).toHaveBeenCalledWith(
    expect.objectContaining({ refreshToken: next.refreshToken }),
  );
  expect(current()).toEqual(next);
});
it('requires same account after revocation and rejects another Apple subject', async () => {
  const s = session();
  f.vault.status.mockResolvedValue(s);
  f.vault.verify.mockResolvedValue(s);
  f.post.mockRejectedValueOnce({ response: { status: 401 } });
  await unlock('');
  expect(useSession.getState().step).toBe('recover');
  f.post.mockResolvedValueOnce({ data: session() });
  await expect(signIn(randomUUID())).rejects.toThrow();
  expect(current()).toBeUndefined();
  expect(f.vault.enroll).not.toHaveBeenCalled();
});
it('prevents a late refresh from restoring a signed out session', async () => {
  const s = session();
  useSession.setState({ current: s, step: 'ready' });
  let complete!: (value: unknown) => void;
  f.post.mockReturnValueOnce(
    new Promise((resolve) => {
      complete = resolve;
    }),
  );
  const request = renew(s);
  await forget();
  complete({ data: s });
  await request;
  expect(current()).toBeUndefined();
  expect(f.vault.rotate).not.toHaveBeenCalled();
});
it('fails closed when storage is unavailable', async () => {
  f.vault.status.mockRejectedValueOnce(Error('locked'));
  await boot();
  expect(useSession.getState().step).toBe('storageError');
  recover();
  expect(current()).toBeUndefined();
});
it('keeps startup gated through a slow first secure storage read', async () => {
  let release!: () => void;
  f.vault.status.mockReturnValueOnce(
    new Promise<void>((resolve) => {
      release = resolve;
    }),
  );
  const task = boot();
  expect(useSession.getState().step).toBe('boot');
  expect(current()).toBeUndefined();
  release();
  await task;
  expect(useSession.getState().step).toBe('login');
});
it('gates simultaneous refreshes until recovery or reauthentication', async () => {
  const s = session();
  useSession.setState({ current: s, step: 'ready' });
  f.post.mockRejectedValueOnce({ response: { status: 503 } });
  const request = renew(s);
  expect(renew(s)).toBe(request);
  expect(useSession.getState().validation).toBe('pending');
  await expect(request).rejects.toThrow();
  expect(useSession.getState().validation).toBe('failed');
  f.post.mockResolvedValueOnce({ data: s });
  await renew(s);
  expect(useSession.getState().validation).toBeUndefined();
  f.post.mockRejectedValueOnce({ response: { status: 401 } });
  await expect(renew(s)).rejects.toThrow();
  expect(useSession.getState().step).toBe('recover');
  expect(current()).toBeUndefined();
});
