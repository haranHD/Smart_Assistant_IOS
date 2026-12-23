import { expect, it } from 'vitest';
import { signInError, signInMessage } from '../src/features/auth/signInError';
it('shows the local server command only for offline localhost sign-in', () => {
  for (const ta of [true, false]) {
    expect(signInMessage('offline', ta, true)).toContain('pnpm.cmd web:test-api');
    expect(signInMessage('offline', ta)).not.toContain('web:test-api');
    expect(signInMessage('rejected', ta, true)).not.toContain('web:test-api');
  }
});
it('distinguishes the HTTPS preflight failure from authentication and network errors', () => {
  expect(signInError(new Error('HTTPS required'))).toBe('https');
  for (const [status, kind] of [
    [undefined, 'offline'],
    [401, 'rejected'],
    [403, 'denied'],
    [429, 'limit'],
    [503, 'unavailable'],
  ] as const) {
    const error = { isAxiosError: true, response: { status }, message: 'sensitive details' };
    expect(signInError(error)).toBe(kind);
    for (const ta of [true, false]) expect(signInMessage(kind, ta)).not.toContain(error.message);
  }
});
