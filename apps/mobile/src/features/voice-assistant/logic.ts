import type { SpeechLanguage } from '@smart-note/contracts';
export type Phase =
  'idle' | 'permission' | 'recording' | 'processing' | 'ready' | 'speaking' | 'cancelled' | 'error';
export const phaseAfterPermission = (allowed: boolean, cancelled: boolean): Phase =>
  cancelled ? 'cancelled' : allowed ? 'recording' : 'error';
export const insert = (previous: string, text: string) =>
  [previous.trimEnd(), text.trim()].filter(Boolean).join(' ');
export type Voice = { language: string; identifier: string; name: string };
export type Preferences = {
  input: SpeechLanguage;
  output: 'en' | 'ta';
  enabled: boolean;
  rate: number;
  ta?: string;
  en?: string;
};
export const defaults: Preferences = { input: 'auto', output: 'en', enabled: true, rate: 1 };
export function selectVoice(voices: Voice[], prefs: Preferences, text: string) {
  const lang = /[\u0B80-\u0BFF]/.test(text) ? 'ta' : prefs.output;
  const matches = voices.filter((v) => v.language.toLowerCase().split(/[-_]/)[0] === lang);
  return (
    matches.find((v) => v.identifier === prefs[lang]) ??
    matches.find((v) => v.language.toLowerCase().replace('_', '-') === lang + '-in') ??
    matches[0]
  );
}

export function playbackEvents(current: () => boolean, transition: (phase: Phase) => void) {
  return {
    done: () => {
      if (current()) transition('ready');
    },
    failed: () => {
      if (current()) transition('error');
    },
  };
}
