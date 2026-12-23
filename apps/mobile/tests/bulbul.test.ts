import { expect, it, vi } from 'vitest';
import { defaults } from '../src/features/voice-assistant/logic';
import { response } from '../src/features/voice-assistant/responses';
import { playBulbul } from '../src/features/voice-assistant/bulbul';

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  play: vi.fn(),
  remove: vi.fn(),
  write: vi.fn(),
  unsubscribe: vi.fn(),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'test' }));
vi.mock('expo-file-system', () => ({
  Paths: { cache: 'test' },
  File: class {
    exists = true;
    uri = 'temp';
    write = mocks.write;
    delete = mocks.remove;
  },
}));
vi.mock('@/config/preview', () => ({ preview: false }));
vi.mock('@/services/api/session', () => ({
  current: () => ({ sessionId: 'test' }),
  useSession: { getState: () => ({ step: 'ready' }), subscribe: () => mocks.unsubscribe },
}));
vi.mock('@/services/api/client', () => ({ apiClient: { post: mocks.post } }));
vi.mock('../src/features/voice-assistant/tamilReview', () => ({ playClip: mocks.play }));

const prefs = { ...defaults, bulbul: 'simran' as const };
it('uses server pace once and cleans temporary audio on playback failure', async () => {
  mocks.post.mockResolvedValueOnce({ data: { data: { wav: 'UklG' } } });
  mocks.play.mockRejectedValueOnce(Error());
  expect(await playBulbul('தமிழ்', prefs, new AbortController().signal)).toBe(false);
  expect(mocks.post.mock.calls[0]?.[1]).toMatchObject({ language: 'ta', pace: 0.9 });
  expect(mocks.play).toHaveBeenCalledWith('temp', 1, expect.anything(), 80000);
  expect(mocks.remove).toHaveBeenCalledOnce();
});
it('allows native fallback after a network failure but suppresses it on stop', async () => {
  const controller = new AbortController();
  mocks.post.mockRejectedValueOnce(Error());
  expect(await playBulbul('Test', prefs, controller.signal)).toBe(false);
  mocks.post.mockResolvedValueOnce({ data: { data: { wav: 'UklG' } } });
  const pending = playBulbul('Test', prefs, controller.signal);
  controller.abort();
  expect(await pending).toBe(true);
});
it('formats four module responses without leaking titles or notes', () => {
  for (const lang of ['en', 'ta'] as const) {
    const replies = (['todo', 'details', 'repetitive', 'reminder'] as const).map((kind) =>
      response(kind, lang, { title: 'Private', description: 'Private' }),
    );
    expect(new Set(replies).size).toBe(4);
    expect(replies.join('')).not.toContain('Private');
  }
  expect(
    response('reminder', 'en', { remindAt: '2026-12-24T02:30:00Z', timezone: 'Asia/Kolkata' }),
  ).toContain('8:00');
});
