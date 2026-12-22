import { createAudioPlayer } from 'expo-audio';
import reviewClip from '../../../assets/audio/ta-review.wav';
import valluvar from '../../../assets/audio/ta-valluvar.wav';
import hema from '../../../assets/audio/ta-hema.wav';

// This clip invites review. It never claims that a task has already been saved.
export async function playTamilReview(
  rate: number,
  signal: AbortSignal,
  choice: 'valluvar' | 'hema' | 'device' = 'device',
): Promise<boolean> {
  return playClip(
    choice === 'valluvar' ? valluvar : choice === 'hema' ? hema : reviewClip,
    rate,
    signal,
    4000,
  );
}
export async function playClip(
  source: number | string,
  rate: number,
  signal: AbortSignal,
  wait: number,
) {
  if (signal.aborted) return false;
  try {
    const player = createAudioPlayer(source);
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let subscription: { remove: () => void } | undefined;
    let stop: (() => void) | undefined;
    try {
      return await new Promise<boolean>((resolve) => {
        stop = () => resolve(false);
        signal.addEventListener('abort', stop, { once: true });
        // Some browsers block audio started after an asynchronous transcription.
        timeout = setTimeout(stop, wait);
        subscription = player.addListener('playbackStatusUpdate', (status) => {
          if (status.error) resolve(false);
          else if (status.didJustFinish) resolve(true);
        });
        player.setPlaybackRate(rate, 'high');
        player.play();
      });
    } finally {
      clearTimeout(timeout);
      if (stop) signal.removeEventListener('abort', stop);
      subscription?.remove();
      player.remove();
    }
  } catch {
    return false;
  }
}
