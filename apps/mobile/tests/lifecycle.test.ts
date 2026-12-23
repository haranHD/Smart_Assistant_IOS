import { it, expect } from 'vitest';
import { connectivity, failureKind, retryRead } from '../src/features/lifecycle/policy';
import en from '../src/localization/en.json';
import ta from '../src/localization/ta.json';

it('does not confuse unknown reachability with offline or a server outage', () => {
  expect(connectivity({})).toBeUndefined();
  expect(connectivity({ isConnected: true, isInternetReachable: false })).toBe(false);
  expect(connectivity({ isConnected: false })).toBe(false);
  expect(connectivity({ isConnected: true })).toBe(true);
});
it.each([
  [{ statusCode: 500 }, 'unavailable'],
  [{ statusCode: 503 }, 'interruption'],
  [{ code: 'ECONNABORTED' }, 'timeout'],
  [{ code: 'ETIMEDOUT' }, 'timeout'],
  [{ code: 'ERR_NETWORK' }, 'unavailable'],
  [{ statusCode: 504 }, 'timeout'],
] as const)('limits retries for %j to one', (error, key) => {
  expect(failureKind(error)).toBe(key);
  expect(retryRead(0, error)).toBe(true);
  expect(retryRead(1, error)).toBe(false);
});
it.each([400, 401, 403, 404, 409, 429])('does not replay failed read for %i', (statusCode) => {
  expect(retryRead(0, { statusCode })).toBe(false);
});
it('has corresponding Tamil copy for all lifecycle messages', () => {
  expect(Object.keys(ta.lifecycle)).toEqual(Object.keys(en.lifecycle));
  for (const text of Object.values(ta.lifecycle)) expect(text).toMatch(/[\u0b80-\u0bff]/);
});
