import { preview } from '@/config/preview';
import { owner } from '@/services/api/session';
import * as Speech from 'expo-speech';
import { File } from 'expo-file-system';
import * as Secure from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import type { SpeechLanguage, SpeechTranscript } from '@smart-note/contracts';
import { apiClient } from '@/services/api/client';
import { defaults, restoreVoicePreferences, type Preferences, type Voice } from './logic';
const web = Platform.OS === 'web';

export const useVoicePrefs = create<{ value: Preferences; failed: boolean }>(() => ({
  value: defaults,
  failed: false,
}));
let queue = Promise.resolve();
export async function loadPrefs() {
  const id = owner();
  const key = 'voice-prefs-' + id;
  useVoicePrefs.setState({ value: defaults, failed: false });
  try {
    const raw = web ? localStorage.getItem(key) : await Secure.getItemAsync(key);
    if (raw && (preview || owner() === id)) {
      const value = restoreVoicePreferences(JSON.parse(raw));
      useVoicePrefs.setState({ value });
    }
  } catch {
    useVoicePrefs.setState({ failed: true });
  }
}
export function savePrefs(change: Partial<Preferences>, onSaved?: () => void) {
  const key = 'voice-prefs-' + owner();
  const value = { ...useVoicePrefs.getState().value, ...change };
  useVoicePrefs.setState({ value, failed: false });
  queue = queue
    .then(async () => {
      if (web) localStorage.setItem(key, JSON.stringify(value));
      else await Secure.setItemAsync(key, JSON.stringify(value));
      onSaved?.();
    })
    .catch(() => useVoicePrefs.setState({ failed: true }));
}
export function cleanup(uri: string | null) {
  if (!uri) return;
  if (web) URL.revokeObjectURL(uri);
  else {
    const file = new File(uri);
    if (file.exists) file.delete();
  }
}
export async function upload(uri: string, language: SpeechLanguage, signal: AbortSignal) {
  if (preview) return (await import('./previewSpeech')).previewSpeech(uri, language, signal);
  const form = new FormData();
  form.append('language', language);
  if (web) {
    const blob = await (await fetch(uri, { signal })).blob();
    form.append('audio', blob, 'voice.' + (blob.type.includes('mp4') ? 'm4a' : 'webm'));
  } else form.append('audio', { uri, name: 'voice.m4a', type: 'audio/mp4' } as unknown as Blob);
  const response = await apiClient.post<{ data: SpeechTranscript }>(
    '/api/v1/voice/transcribe',
    form,
    {
      signal,
      timeout: 100000,
      headers: { 'Content-Type': web ? undefined : 'multipart/form-data' },
    },
  );
  return response.data.data;
}
export interface Output {
  voices: () => Promise<Voice[]>;
  stop: () => Promise<void>;
  speak: (text: string, voice: Voice, rate: number, end: () => void, error: () => void) => void;
}
export const output: Output = {
  voices: async () => {
    const voices = await Speech.getAvailableVoicesAsync();
    return web
      ? voices.filter((v) =>
          window.speechSynthesis
            .getVoices()
            .some((local) => local.localService && local.voiceURI === v.identifier),
        )
      : voices;
  },
  stop: () => Speech.stop(),
  speak: (text, voice, rate, end, error) =>
    Speech.speak(text, {
      voice: voice.identifier,
      language: voice.language,
      volume: 1,
      useApplicationAudioSession: true,
      rate,
      onDone: end,
      onStopped: end,
      onError: error,
    }),
};
