import { expect, it } from 'vitest';
import { forTamilVoice, tanglish } from '../src/features/voice-assistant/tanglish';
import { voiceTask } from '../src/features/voice-assistant/task';

it('gives only the Tamil speech engine pronunciation hints', () => {
  const text = 'நாளைக்கு client call பண்ணணும்';
  expect(forTamilVoice(text)).toBe('நாளைக்கு கிளையன்ட் கால் பண்ணணும்');
  expect(voiceTask(text).description).toBe(text);
  expect(forTamilVoice('Callum 4.30')).toBe('Callum 4.30');
});

it('recognizes the numbered command from the synthetic Tamil recording', () => {
  expect(voiceTask(tanglish('task 4, ஆட்டுப் பண்ணிரு')).title).toBe('Task 4');
  expect(tanglish('ஆட்டுப் பால்')).toBe('ஆட்டுப் பால்');
});

it.each([
  'task 4 ah add panniru',
  'டாஸ்க் 4ஆ ஆட் பண்ணிரு',
  'task four ah add panniru',
  'டாஸ்க் நாலு ஆ அட் பண்ணிரு',
])('recognizes %s', (input) => {
  expect(voiceTask(tanglish(input))).toEqual({
    title: 'Task 4',
    description: 'task 4-ஐ add பண்ணிரு',
  });
});
it('preserves context and names', () => {
  expect(tanglish('நாளைக்கு கிளையன்ட் கால் பண்ணணும்')).toBe('நாளைக்கு client call பண்ணணும்');
  expect(tanglish('Ravi 4.30 meeting. கால் வலி')).toBe('Ravi 4.30 meeting. கால் வலி');
  expect(tanglish('naalaikku client call pannanum')).toBe('நாளைக்கு client call பண்ணணும்');
});
