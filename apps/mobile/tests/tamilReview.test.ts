import { afterEach, expect, it, vi } from 'vitest';
import { playTamilReview } from '../src/features/voice-assistant/tamilReview';

const player = vi.hoisted(() => ({
  addListener: vi.fn(),
  setPlaybackRate: vi.fn(),
  play: vi.fn(),
  remove: vi.fn(),
}));
vi.mock('expo-audio', () => ({ createAudioPlayer: vi.fn(() => player) }));
import { createAudioPlayer } from 'expo-audio';
vi.mock('../assets/audio/ta-review.wav', () => ({ default: 1 }));
vi.mock('../assets/audio/ta-valluvar.wav', () => ({ default: 2 }));
vi.mock('../assets/audio/ta-hema.wav', () => ({ default: 3 }));

afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

it.each([
  ['valluvar', 2],
  ['hema', 3],
] as const)('uses the chosen Tamil confirmation %s', async (voice, asset) => {
  const playback = playTamilReview(0.9, new AbortController().signal, voice);
  expect(createAudioPlayer).toHaveBeenCalledWith(asset);
  player.addListener.mock.calls[0][1]({ didJustFinish: true });
  expect(await playback).toBe(true);
});

it('plays the Tamil review clip at the selected rate and releases it on completion', async () => {
  const playback = playTamilReview(1.25, new AbortController().signal);
  expect(player.setPlaybackRate).toHaveBeenCalledWith(1.25, 'high');
  expect(player.play).toHaveBeenCalledOnce();
  player.addListener.mock.calls[0][1]({ didJustFinish: true });
  expect(await playback).toBe(true);
  expect(player.remove).toHaveBeenCalledOnce();
});

it('releases playback when stopped and ignores late completion', async () => {
  const controller = new AbortController();
  const playback = playTamilReview(1, controller.signal);
  controller.abort();
  player.addListener.mock.calls[0][1]({ didJustFinish: true });
  expect(await playback).toBe(false);
  expect(player.remove).toHaveBeenCalledOnce();
});

it('allows speech fallback when playback fails or stalls', async () => {
  vi.useFakeTimers();
  const signal = new AbortController().signal;
  const failed = playTamilReview(1, signal);
  player.addListener.mock.calls[0][1]({ error: 'Playback blocked' });
  expect(await failed).toBe(false);
  const stalled = playTamilReview(1, signal);
  await vi.advanceTimersByTimeAsync(4000);
  expect(await stalled).toBe(false);
  expect(player.remove).toHaveBeenCalledTimes(2);
});
