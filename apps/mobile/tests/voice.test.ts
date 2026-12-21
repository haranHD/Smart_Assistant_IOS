import { initializeI18n, resources } from '../src/localization';
import { it, expect } from 'vitest';
import {
  playbackEvents,
  transcriptionError,
  defaults,
  selectVoice,
  insert,
  phaseAfterPermission,
} from '../src/features/voice-assistant/logic';
it('distinguishes offline uploads, worker failures, empty recordings and timeouts', () => {
  expect(transcriptionError('ERR_NETWORK')).toBe('networkError');
  expect(transcriptionError('ERR_BAD_REQUEST', 403)).toBe('accessDenied');
  expect(transcriptionError('RATE_LIMIT_EXCEEDED', 429)).toBe('BUSY');
  expect(transcriptionError('TOO_LONG', 413)).toBe('TOO_LONG');
  expect(transcriptionError('SERVICE_UNAVAILABLE', 503)).toBe('unavailable');
  expect(transcriptionError('MODEL_UNAVAILABLE', 503)).toBe('unavailable');
  expect(transcriptionError('EMPTY_AUDIO', 400)).toBe('recordFailed');
  expect(transcriptionError('ECONNABORTED')).toBe('TIMEOUT');
  expect(transcriptionError('NO_SPEECH', 422)).toBe('NO_SPEECH');
});
it('permission and cancellation gate recording', () => {
  expect(phaseAfterPermission(false, false)).toBe('error');
  expect(phaseAfterPermission(true, true)).toBe('cancelled');
  expect(phaseAfterPermission(true, false)).toBe('recording');
});
it('preserves reviewed text and never substitutes English for Tamil', () => {
  const text = insert('Meeting', ' தமிழ் ');
  expect(text).toBe('Meeting தமிழ்');
  const en = { language: 'en-IN', identifier: 'english', name: 'English' };
  expect(selectVoice([en], defaults, text)).toBeUndefined();
  const ta = { ...en, language: 'ta-IN', identifier: 'tamil' };
  expect(selectVoice([en, ta], defaults, text)).toBe(ta);
});

it('ends playback and ignores callbacks after stop or cancellation', () => {
  let active = true;
  const phases: string[] = [];
  const events = playbackEvents(
    () => active,
    (p) => phases.push(p),
  );
  events.done();
  events.failed();
  active = false;
  events.done();
  expect(phases).toEqual(['ready', 'error']);
});

it('uses the output language for confirmation without changing the interface', async () => {
  const i18n = await initializeI18n('en');
  const language = i18n.language;
  expect(i18n.t('voice.transcriptReady', { lng: 'ta' })).toBe('செக் பண்ணிக்கலாம்.');
  expect(i18n.t('voice.transcriptReady', { lng: 'en' })).toBe('Transcript ready');
  expect(i18n.language).toBe(language);
});

it.each(['en', 'ta'] as const)(
  'distinguishes lookup, missing voice and playback errors in %s',
  (lang) => {
    const { missing, voiceLookupFailed, playbackFailed } = resources[lang].translation.voice;
    const messages = [missing, voiceLookupFailed, playbackFailed];
    expect(messages.every((message) => message.trim().length > 0)).toBe(true);
    expect(new Set(messages).size).toBe(3);
  },
);
