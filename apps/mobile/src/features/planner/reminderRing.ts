import { createAudioPlayer } from 'expo-audio';
import ring from '../../../assets/audio/reminder_ring.wav';

let stopPrevious: (() => void) | undefined;

export function ringOnce() {
  stopPrevious?.();
  const player = createAudioPlayer(ring);
  const timer = setTimeout(stop, 6500);
  function stop() {
    clearTimeout(timer);
    if (stopPrevious !== stop) return;
    stopPrevious = undefined;
    player.remove();
  }
  stopPrevious = stop;
  player.addListener('playbackStatusUpdate', (status) => {
    if (status.didJustFinish || status.error) stop();
  });
  player.play();
}
