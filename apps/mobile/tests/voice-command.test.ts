import { expect, it } from 'vitest';
import { commandMode, usableTranscript, reply } from '../src/features/voice-assistant/commandReply';

it('only global authenticated mode can dispatch, never draft or preview microphones', () => {
  expect(commandMode(true, false)).toBe(true);
  expect(commandMode(false, false)).toBe(false);
  expect(commandMode(undefined, false)).toBe(false);
  expect(commandMode(true, true)).toBe(false);
});
it('abstains on empty, oversized and low language confidence transcripts', () => {
  expect(usableTranscript(' ', null)).toBe(false);
  expect(usableTranscript('x'.repeat(1001), 1)).toBe(false);
  expect(usableTranscript('add task milk', 0.2)).toBe(false);
  expect(usableTranscript('add task milk', null)).toBe(true);
});
it('reads actual results and distinguishes confirmation, failure and saved responses', () => {
  expect(
    reply({ state: 'results', intent: 'LIST_PENDING_TASKS', items: ['Milk', 'Call Kumar'] }, 'en'),
  ).toBe('Milk. Call Kumar');
  expect(reply({ state: 'confirm', intent: 'DELETE_NOTE', items: ['Milk'] }, 'en')).toContain(
    'Delete this item? Milk',
  );
  expect(reply({ state: 'clarify', intent: 'UNKNOWN_INTENT', reason: 'failed' }, 'en')).toContain(
    'Could not verify',
  );
  expect(reply({ state: 'saved', intent: 'CREATE_REMINDER' }, 'ta')).toBe('ரிமைண்டர் செட் பண்ணிட்டேன்.');
});
