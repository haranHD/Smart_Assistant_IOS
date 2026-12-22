import { expect, it } from 'vitest';
import { taskIntent, voiceTask, saveCommand } from '../src/features/voice-assistant/task';
import { initial, payload } from '../src/features/planner/model';

it.each([
  [
    'Call the manager tomorrow at 10 AM and save.',
    'Call the manager',
    'Call the manager tomorrow at 10 AM',
  ],
  ['Save task to check the invoice', 'Check the invoice', 'check the invoice'],
  ['நாளைக்கு client call பண்ணணும் சேவ் பண்ணு', 'Call client', 'நாளைக்கு client call பண்ணணும்'],
  ['நாளை ரவியை அழைக்க வேண்டும் சேமி', 'ரவியை அழைக்கவும்', 'நாளை ரவியை அழைக்க வேண்டும்'],
  ['task 4 ah add panniru save', 'Task 4', 'task 4 ah add panniru'],
])('extracts an explicit save request from %s', (text, title, description) => {
  expect(saveCommand(text)).toEqual({ title, description });
});

it('supports a follow-up save command on an existing unsaved draft', () => {
  expect(saveCommand('save', 'Call Ravi')).toEqual({
    title: 'Call Ravi',
    description: 'Call Ravi',
  });
});
it.each([
  'save',
  'save money',
  'Save the report',
  'do not save',
  'Call Ravi but don’t save',
  'நாளை சேமிக்க வேண்டாம்',
  'Can you save?',
  'delete task 4 and save',
  'Remind me to call Ravi, save',
  'assign it to the savings team',
  'add a task save',
])('does not auto-save %s', (text) => {
  expect(saveCommand(text)).toBeUndefined();
});

it.each([
  ['நாளைக்கு client call பண்ணணும்', 'Call client'],
  ['Naalaikku Ravi ku call pannanum', 'Call Ravi'],
  ['நாளைக்கு காலை 10 மணிக்கு team meeting attend பண்ணணும்.', 'Attend team meeting'],
  ['project report submit panniru', 'Submit project report'],
  ['நாளை ரவியை அழைக்க வேண்டும்', 'ரவியை அழைக்கவும்'],
  ['Please create a new task called review the contract', 'Review the contract'],
  ['Tomorrow, I need to call the manager at 10 AM. Discuss the budget.', 'Call the manager'],
  ['Please send the report to Priya before noon.', 'Send the report to Priya'],
  ['நாளை நான் அறிக்கையை அனுப்ப வேண்டும். இது முக்கியம்.', 'அறிக்கையை அனுப்ப வேண்டும்'],
  ['Review the attachment today.', 'Review the attachment'],
  ['Buy milk', 'Buy milk'],
])('keeps the full voice description in the task payload for %s', (text, title) => {
  expect(payload('todo', { ...initial(), ...voiceTask(text) })).toMatchObject({
    title,
    description: text,
  });
});
it.each([
  ['task 4 ah add panniru', 'reviewTask'],
  ['Call Ravi', 'reviewTask'],
  ['Add a task', 'needAction'],
  ['ஒரு பணி சேர்', 'needAction'],
  ['Delete task 4', 'changeRequest'],
  ['task 4 delete பண்ணு', 'changeRequest'],
  ['Remind me to call Ravi', 'reminderRequest'],
  ['நாளை நினைவூட்டு', 'reminderRequest'],
])('routes %s to the correct reply', (text, intent) => {
  expect(taskIntent(text)).toBe(intent);
});
it('bounds long titles without shortening the description', () => {
  const text = 'Plan ' + 'presentation '.repeat(50).trim();
  expect(voiceTask(text).title.length).toBeLessThanOrEqual(72);
  expect(voiceTask(text).description).toBe(text);
});
