import { createAudioPlayer } from 'expo-audio';
import reviewClip from '../../../assets/audio/ta-review.wav';

// This clip invites review. It never claims that a task has already been saved.
export async function playTamilReview(rate: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return false;
  try {
    const player = createAudioPlayer(reviewClip);
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let subscription: { remove: () => void } | undefined;
    let stop: (() => void) | undefined;
    try {
      return await new Promise<boolean>((resolve) => {
        stop = () => resolve(false);
        signal.addEventListener('abort', stop, { once: true });
        // Some browsers block audio started after an asynchronous transcription.
        timeout = setTimeout(stop, 4000);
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
