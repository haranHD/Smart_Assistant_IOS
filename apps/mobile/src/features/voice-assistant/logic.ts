import type { SpeechLanguage } from '@smart-note/contracts';
export type Phase =
  'idle' | 'permission' | 'recording' | 'processing' | 'ready' | 'speaking' | 'cancelled' | 'error';
export const phaseAfterPermission = (allowed: boolean, cancelled: boolean): Phase =>
  cancelled ? 'cancelled' : allowed ? 'recording' : 'error';
export const insert = (previous: string, text: string) =>
  [previous.trimEnd(), text.trim()].filter(Boolean).join(' ');
export type Voice = { language: string; identifier: string; name: string; quality?: string };
export type Preferences = {
  bulbul?: 'local' | 'simran' | 'narrator';
  announce?: boolean;
  input: SpeechLanguage;
  output: 'en' | 'ta';
  englishReplay?: boolean;
  enabled: boolean;
  rate: number;
  confirmation?: 'valluvar' | 'hema' | 'device';
  neuralReplay?: boolean;
  ta?: string;
  en?: string;
};
export const defaults: Preferences = { input: 'ta', output: 'en', enabled: true, rate: 0.9 };
export function restoreVoicePreferences(stored: Record<string, unknown>): Preferences {
  const value = { ...defaults, ...stored };
  if (value.input !== 'ta' && value.input !== 'en') value.input = defaults.input;
  if (value.output !== 'ta' && value.output !== 'en') value.output = defaults.output;
  delete (value as Record<string, unknown>).hi;
  return value;
}
export function transcriptionError(code: string, status?: number) {
  if (code === 'PAIR') return 'pairCode';
  if (status === 403 || status === 401) return 'accessDenied';
  if (status === 429) return 'BUSY';
  if (status === 413 && code !== 'TOO_LONG') return 'TOO_LARGE';
  switch (code) {
    case 'NO_SPEECH':
    case 'BUSY':
    case 'TOO_LARGE':
    case 'TOO_LONG':
    case 'INVALID_AUDIO':
    case 'TIMEOUT':
      return code;
    case 'EMPTY_AUDIO':
      return 'recordFailed';
    case 'ECONNABORTED':
    case 'ETIMEDOUT':
      return 'TIMEOUT';
    case 'SERVICE_UNAVAILABLE':
    case 'MODEL_UNAVAILABLE':
      return 'unavailable';
    default:
      return status == null ? 'networkError' : 'unavailable';
  }
}

export function selectVoice(voices: Voice[], prefs: Preferences, text: string) {
  const lang = /[\u0B80-\u0BFF]/.test(text) ? 'ta' : /[a-z]/i.test(text) ? 'en' : prefs.output;
  const matches = voices.filter((v) => v.language.toLowerCase().split(/[-_]/)[0] === lang);
  return (
    matches.find((v) => v.identifier === prefs[lang]) ??
    matches.find(
      (v) =>
        v.quality === 'Enhanced' && v.language.toLowerCase().replace('_', '-') === lang + '-in',
    ) ??
    matches.find((v) => v.language.toLowerCase().replace('_', '-') === lang + '-in') ??
    matches.find((v) => v.quality === 'Enhanced') ??
    matches[0]
  );
}

export function playbackParts(voices: Voice[], prefs: Preferences, text: string) {
  const primary = selectVoice(voices, prefs, text);
  if (!primary) return [];
  const byScript = {
    en: selectVoice(voices, prefs, 'English'),
    ta: selectVoice(voices, prefs, 'தமிழ்'),
  };
  const parts: { voice: Voice; text: string }[] = [];
  let start = 0;
  let current: Voice | undefined;
  for (const word of text.matchAll(/[a-z]+|[\u0B80-\u0BFF]+/gi)) {
    const next = (/[a-z]/i.test(word[0]) ? byScript.en : byScript.ta) ?? primary;
    if (current && next !== current) {
      parts.push({ voice: current, text: text.slice(start, word.index) });
      start = word.index;
    }
    current = next;
  }
  if (current) parts.push({ voice: current, text: text.slice(start) });
  return parts;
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
