import { it, expect } from 'vitest';
import { parseCommand, type Intent } from '../../src/modules/voice-assistant/commands';
const samples: Record<Intent, string[]> = {
  CREATE_TASK: [
    'Create a task to call Kumar.',
    'குமாருக்கு கால் பண்ணணும்.',
    'Kumar ku call pannanum, task add pannu.',
    'குமார் task add பண்ணு',
  ],
  CREATE_REPETITIVE_TASK: [
    'Add a daily task exercise',
    'தினமும் உடற்பயிற்சி பணி சேர்',
    'Daily morning exercise task add pannu.',
    'தினமும் exercise task add பண்ணு',
  ],
  CREATE_NOTE: [
    'Add note buy milk',
    'குறிப்பு சேர் பால் வாங்கு',
    'Note add pannu, client meeting completed.',
    'நோட் add பண்ணு, meeting',
  ],
  CREATE_REMINDER: [
    'Remind me to call tomorrow morning at 8 AM',
    'நாளைக்கு காலை எட்டு மணிக்கு மீட்டிங் ரிமைண்டர் வை',
    'Naalaiku morning 8 manikku meeting reminder set pannu.',
    'நாளைக்கு morning 8 manikku meeting reminder set பண்ணு',
  ],
  LIST_PENDING_TASKS: [
    'Show pending tasks',
    'இன்று நிலுவை பணிகள் காட்டு',
    'Innaiku pending tasks enna?',
    'இன்னைக்கு pending tasks என்ன?',
  ],
  LIST_COMPLETED_TASKS: [
    'Show completed tasks',
    'முடிந்த பணிகள் காட்டு',
    'completed tasks kaatu',
    'completed பணிகள் காட்டு',
  ],
  LIST_REMINDERS: ['List reminders', 'ரிமைண்டர்கள் காட்டு', 'reminders kaatu', 'reminders காட்டு'],
  SEARCH_TASKS: [
    'Search tasks for milk',
    'பணி பால் தேடு',
    'milk task search pannu',
    'milk பணி தேடு',
  ],
  SEARCH_NOTES: [
    'Find notes meeting',
    'குறிப்பு பால் தேடு',
    'milk note search pannu',
    'milk குறிப்பு தேடு',
  ],
  READ_NOTE: ['Read note meeting', 'குறிப்பு பால் படி', 'meeting note padi', 'meeting குறிப்பு படி'],
  COMPLETE_TASK: [
    'Complete task milk',
    'பணி பால் முடி',
    'milk task complete pannu',
    'milk பணி முடி',
  ],
  REOPEN_TASK: [
    'Reopen task milk',
    'பணி பால் மீண்டும் திற',
    'milk task reopen pannu',
    'milk task ரீஓபன் பண்ணு',
  ],
  UPDATE_TASK: [
    'Rename task milk to tea',
    'பணி பால் ஆக தேநீர் மாற்று',
    'milk task nu tea update pannu',
    'milk task to tea மாற்று',
  ],
  UPDATE_REMINDER: [
    'Change reminder milk to tomorrow 8 AM',
    'ரிமைண்டர் பால் ஆக நாளைக்கு காலை எட்டு மணிக்கு மாற்று',
    'milk reminder to naalaiku morning 8 manikku update pannu',
    'milk reminder to நாளைக்கு காலை எட்டு மணிக்கு மாற்று',
  ],
  DELETE_TASK: ['Delete task milk', 'பணி பால் நீக்கு', 'milk task delete pannu', 'milk task நீக்கு'],
  DELETE_NOTE: ['Delete note milk', 'குறிப்பு பால் நீக்கு', 'milk note delete pannu', 'milk note நீக்கு'],
  DELETE_REMINDER: [
    'Delete reminder milk',
    'ரிமைண்டர் பால் நீக்கு',
    'milk reminder delete pannu',
    'milk reminder நீக்கு',
  ],
  UNKNOWN_INTENT: ['Do not create a task', 'வேண்டாம்', 'task add panna vendam', 'delete task பண்ணாத'],
};
const parse = (s: string) => parseCommand(s, 'Asia/Kolkata', new Date('2026-12-23T00:00:00Z'));
for (const [intent, phrases] of Object.entries(samples))
  for (const text of phrases)
    it(intent + ' ' + text, () => expect(parse(text).intent).toBe(intent));
it('resolves local dates and extracts titles', () => {
  expect(parse(samples.CREATE_REMINDER[2]!)).toMatchObject({
    title: 'meeting',
    remindAt: '2026-12-24T02:30:00.000Z',
  });
  expect(parse('Adutha Monday evening 6 manikku meeting reminder set pannu')).toMatchObject({
    title: 'meeting',
    remindAt: '2026-12-28T12:30:00.000Z',
  });
  expect(parse('Set reminder today 8 AM for lunch').remindAt).toBe('2026-12-23T02:30:00.000Z');
  expect(parse('Kumar ku call pannanum.').title).toBe('Call Kumar');
  expect(parse(samples.CREATE_TASK[2]!).title).toBe('Call Kumar');
  expect(parse(samples.CREATE_TASK[0]!).title).toBe('call Kumar');
  expect(parse(samples.CREATE_TASK[1]!).title).toBe('கால் குமார்');
  expect(parse('Set a reminder for tomorrow at 8 AM to call Kumar').title).toBe('call Kumar');
  expect(parse('Create a daily task to exercise').title).toBe('exercise');
  expect(parse('Mark task milk as done')).toMatchObject({ intent: 'COMPLETE_TASK', title: 'milk' });
  expect(parse('Daily morning 8 manikku exercise task add pannu')).toMatchObject({
    time: '08:00',
    title: 'exercise',
  });
  expect(parse('Add reminder today evening 6 PM for review').remindAt).toBe(
    '2026-12-23T12:30:00.000Z',
  );
  expect(parse(samples.CREATE_REPETITIVE_TASK[2]!)).toMatchObject({
    title: 'exercise',
    description: 'morning',
  });
  expect(parse('Add high priority task milk description get two')).toMatchObject({
    priority: 'high',
    title: 'milk',
    description: 'get two',
  });
});
for (const text of [
  'Add task',
  'Set reminder tomorrow at 8',
  'Set reminder meeting tomorrow',
  'Set reminder meeting at 8 pm',
  'Set reminder today 2 AM call',
  'Set reminder call tomorrow morning 8 pm',
  'Create a task to call and delete note meeting',
  'Create task milk or tea',
  'Delete all tasks',
  'Cancel create task milk',
  'Create weekly task walk',
  'Create task maybe buy milk',
  'Add reminder tomorrow 8 AM',
  'Remind me tomorrow at 8 am and 9 am to call',
])
  it('clarifies ' + text, () => expect(parse(text).intent).toBe('UNKNOWN_INTENT'));
