import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';
import { preview } from '@/config/preview';
import { current, useSession } from '@/services/api/session';
import { apiClient } from '@/services/api/client';
import { playClip } from './tamilReview';
import type { Preferences } from './logic';

export function usesBulbul(p: Preferences) {
  return !preview && (p.bulbul === 'simran' || p.bulbul === 'narrator');
}

export async function playBulbul(text: string, p: Preferences, parent: AbortSignal) {
  const session = current()?.sessionId;
  // Cancellation consumes the request so a stale response cannot start native fallback.
  if (!session || useSession.getState().step !== 'ready' || parent.aborted) return true;
  if (!usesBulbul(p) || !text.trim() || text.length > 300) return false;
  const controller = new AbortController();
  const { signal } = controller;
  const cancel = () => controller.abort();
  parent.addEventListener('abort', cancel, { once: true });
  const unsubscribe = useSession.subscribe((state) => {
    if (state.step !== 'ready' || state.current?.sessionId !== session) cancel();
  });
  let file: File | undefined;
  let url: string | undefined;
  try {
    const result = await apiClient.post<{ data: { wav: string } }>(
      '/api/v1/voice/synthesize',
      {
        text,
        language: /[\u0B80-\u0BFF]/.test(text) ? 'ta' : p.output,
        voice: p.bulbul,
        pace: p.rate,
      },
      { signal, timeout: 15000 },
    );
    if (signal.aborted || current()?.sessionId !== session) return true;
    const { wav } = result.data.data;
    if (!wav?.startsWith('UklG') || wav.length > 4000000) return false;
    if (Platform.OS === 'web') {
      const bytes = Uint8Array.from(atob(wav), (c) => c.charCodeAt(0));
      url = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
    } else {
      file = new File(Paths.cache, 'bulbul-' + randomUUID() + '.wav');
      file.write(wav, { encoding: 'base64' });
    }
    // Pace was already applied by Bulbul.
    const played = await playClip(url ?? file!.uri, 1, signal, 80000);
    return played || signal.aborted;
  } catch {
    return signal.aborted || current()?.sessionId !== session;
  } finally {
    unsubscribe();
    parent.removeEventListener('abort', cancel);
    if (url) URL.revokeObjectURL(url);
    try {
      if (file?.exists) file.delete();
    } catch {
      // Cache eviction can remove the file first.
    }
  }
}
