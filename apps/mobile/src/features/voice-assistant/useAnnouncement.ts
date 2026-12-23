import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';
import { setAudioModeAsync } from 'expo-audio';
import { current } from '@/services/api/session';
import type { Kind } from '../planner/model';
import { output, useVoicePrefs } from './services';
import { selectVoice } from './logic';
import { response } from './responses';
import { playBulbul, usesBulbul } from './bulbul';

// Called only after a successful create. Playback never determines save status.
export function useAnnouncement() {
  const focused = useIsFocused();
  const live = useRef(false);
  const active = useRef<AbortController | null>(null);
  const stop = useCallback(() => {
    active.current?.abort();
    active.current = null;
  }, []);
  useEffect(() => {
    live.current = focused;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') stop();
    });
    return () => {
      live.current = false;
      sub.remove();
      stop();
    };
  }, [focused, stop]);

  async function announce(kind: Kind, data: unknown) {
    const p = useVoicePrefs.getState().value;
    const session = current()?.sessionId;
    if (
      !session ||
      !p.announce ||
      !p.enabled ||
      !live.current ||
      AppState.currentState !== 'active'
    )
      return;
    stop();
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const valid = () => !signal.aborted && session === current()?.sessionId;
    try {
      const text = response(kind, p.output, data);
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (!valid()) return;
      if (usesBulbul(p) && (await playBulbul(text, p, signal))) return;
      if (!valid()) return;
      const voice = selectVoice(await output.voices(), p, text);
      if (voice && valid()) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(() => controller.abort(), 15000);
          function finish() {
            clearTimeout(timer);
            signal.removeEventListener('abort', interrupt);
            resolve();
          }
          function interrupt() {
            void output.stop().catch(() => {});
            finish();
          }
          signal.addEventListener('abort', interrupt, { once: true });
          try {
            output.speak(text, voice, p.rate, finish, finish);
          } catch {
            finish();
          }
        });
      }
    } finally {
      if (active.current === controller) active.current = null;
    }
  }
  return { announce, stop };
}
