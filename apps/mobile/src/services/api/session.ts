import { preview } from '@/config/preview';
import { vault } from '@/features/security/vault';
import type { Credential } from '@/features/security/pin';
import axios from 'axios';
import { create } from 'zustand';
import { getMobileConfig } from '@/config/env';

const config = getMobileConfig();
const url = config.apiBaseUrl;
const auth = axios.create({ baseURL: url + '/api/v1/auth', timeout: 15000 });
auth.interceptors.request.use((request) => {
  if (
    !url.startsWith('https://') &&
    !(config.appEnv === 'development' && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url))
  )
    throw Error('HTTPS required');
  return request;
});
type Session = { accessToken: string; refreshToken?: string; userId: string; sessionId: string };
type Step = 'boot' | 'login' | 'unlock' | 'setup' | 'change' | 'recover' | 'ready' | 'storageError';
export const useSession = create<{
  current?: Session;
  expired: boolean;
  step: Step;
  validation?: 'pending' | 'failed';
}>(() => ({
  step: vault ? 'boot' : 'login',
  expired: false,
}));
export const current = () => useSession.getState().current;
export function owner() {
  if (preview) return 'expo-go-preview';
  const id = current()?.userId;
  if (!id) throw Error('Login required');
  return id;
}
function accept(value: Session) {
  useSession.setState({ current: value, validation: undefined, expired: false, step: 'ready' });
}
export async function nonce() {
  return (await auth.post<{ nonce: string }>('/nonce')).data.nonce;
}
let staged: Session | undefined;
let changeGrant: string | undefined;
export async function checkCurrent(pin: string) {
  const active = current();
  if (!active || !vault || useSession.getState().step !== 'change') return false;
  const record = await vault.verify(pin);
  if (!record || record.sessionId !== active.sessionId || current()?.sessionId !== active.sessionId)
    return false;
  changeGrant = active.sessionId;
  return true;
}
export function cancelChange() {
  changeGrant = undefined;
  if (useSession.getState().step === 'change') useSession.setState({ step: 'ready' });
}
export async function boot() {
  if (!vault || !['boot', 'storageError'].includes(useSession.getState().step)) return;
  try {
    const record = await vault.status();
    useSession.setState({ step: record ? 'unlock' : 'login' });
  } catch {
    useSession.setState({ step: 'storageError' });
  }
}
function credential(s: Session): Credential {
  if (!s.refreshToken) throw Error('Native credential missing');
  return { sessionId: s.sessionId, userId: s.userId, refreshToken: s.refreshToken };
}
export async function signIn(identityToken: string) {
  if (!vault) throw Error('Requires iOS');
  const record = await vault.status();
  const { data } = await auth.post<Session>('/apple', {
    identityToken,
    replaceSessionId: record?.sessionId,
  });
  if (record && data.userId !== record.userId) throw Error('Account mismatch');
  credential(data);
  staged = data;
  useSession.setState({ step: 'setup' });
}
export function recover() {
  staged = undefined;
  changeGrant = undefined;
  vault?.lock();
  useSession.setState({
    step: 'recover',
    expired: true,
    current: undefined,
    validation: undefined,
  });
}
export async function finishPin(pin: string, confirmation: string) {
  if (!vault) throw Error('Requires iOS');
  const fresh = staged;
  if (!fresh && pending) await pending;
  const s = fresh ?? current();
  if (!s || (!fresh && (useSession.getState().step !== 'change' || changeGrant !== s.sessionId)))
    throw Error('Sign in again');
  await vault.enroll(pin, confirmation, credential(s));
  changeGrant = undefined;
  if (fresh) {
    staged = undefined;
    accept(fresh);
  } else if (current()?.sessionId === s.sessionId && !useSession.getState().expired) {
    useSession.setState({ step: 'ready' });
  }
}
export async function unlock(pin: string) {
  if (!vault) return false;
  const stored = await vault.verify(pin);
  if (!stored) return false;
  try {
    const { data } = await auth.post<Session>('/refresh', { refreshToken: stored.refreshToken });
    if (data.sessionId !== stored.sessionId || data.userId !== stored.userId)
      throw Error('Wrong session');
    await vault.rotate(credential(data));
    accept(data);
    return true;
  } catch (error) {
    vault.lock();
    if (axios.isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) {
      recover();
      return true;
    }
  }
  // Do not retain Axios errors containing the refresh request body.
  throw Error('Session unavailable');
}
export function changePin() {
  if (vault && current()?.refreshToken) useSession.setState({ step: 'change' });
}
export async function cancelSetup() {
  const session = staged;
  if (!session) return;
  await auth.post('/logout', {}, { headers: { Authorization: 'Bearer ' + session.accessToken } });
  await forget();
}
const web = { withCredentials: true, headers: { 'X-SNA-Web': '1' } };
export async function signInTest(account: string, code: string) {
  if (
    !__DEV__ ||
    !/^http:\/\/localhost:\d+$/.test(url) ||
    config.appEnv !== 'development' ||
    typeof window === 'undefined' ||
    window.location.hostname !== 'localhost'
  )
    throw Error('Unavailable');
  accept((await auth.post<Session>('/development', { account, code }, web)).data);
}
let pending: Promise<void> | undefined;
export function renew(s: Session) {
  if (useSession.getState().expired || current() !== s)
    return Promise.reject(Error('Session unavailable'));
  if (!pending) {
    useSession.setState({ validation: 'pending' });
    pending = auth
      .post<Session>(
        '/refresh',
        s.refreshToken ? { refreshToken: s.refreshToken } : { sessionId: s.sessionId },
        s.refreshToken ? {} : web,
      )
      .then(async ({ data }) => {
        if (current() !== s) return;
        if (data.sessionId !== s.sessionId || data.userId !== s.userId) {
          expire();
          throw Error('Account changed');
        }
        if (s.refreshToken && vault) {
          try {
            await vault.rotate(credential(data));
          } catch {
            if (current() === s) recover();
            throw Error('Secure storage unavailable');
          }
        }
        if (current() === s && !useSession.getState().expired)
          useSession.setState({ current: data, validation: undefined });
      })
      .catch((e: unknown) => {
        if (
          current() === s &&
          axios.isAxiosError(e) &&
          [401, 403].includes(e.response?.status ?? 0)
        )
          expire();
        else if (current() === s) useSession.setState({ validation: 'failed' });
        throw Error('Session unavailable');
      })
      .finally(() => {
        pending = undefined;
      });
  }
  return pending;
}
function expire() {
  if (vault) recover();
  else
    useSession.setState({
      expired: true,
      step: 'login',
      current: undefined,
      validation: undefined,
    });
}
export async function forget() {
  staged = undefined;
  changeGrant = undefined;
  useSession.setState({ current: undefined, validation: undefined, expired: false, step: 'boot' });
  try {
    await vault?.clear();
    useSession.setState({ step: 'login' });
  } catch {
    useSession.setState({ step: 'storageError' });
    throw Error('Storage unavailable');
  }
}
export const browserOptions = web;
