import { response } from './responses';
export function commandMode(global: boolean | undefined, preview: boolean) {
  return global === true && !preview;
}
export function usableTranscript(text: string, languageProbability: number | null | undefined) {
  // Language confidence is only a reason to abstain, never proof that the words are correct.
  return (
    !!text.trim() &&
    text.length <= 1000 &&
    (languageProbability == null || (languageProbability >= 0.6 && languageProbability <= 1))
  );
}
export type Answer = {
  state: 'saved' | 'updated' | 'deleted' | 'undone' | 'confirm' | 'results' | 'clarify';
  intent: string;
  items?: string[];
  more?: boolean;
  reason?: string;
};
const messages: Record<string, [string, string]> = {
  executing: ['Executing…', 'செயல்படுத்துகிறேன்…'],
  saved: ['Saved', 'சேமித்தாச்சு'],
  clarify: ['Clarification required', 'கூடுதல் விவரம் தேவை'],
  results: ['Results', 'முடிவுகள்'],
  updated: ['Updated.', 'மாத்திட்டேன்.'],
  deleted: ['Deleted.', 'நீக்கிட்டேன்.'],
  undone: ['Creation undone.', 'சேர்த்ததை நீக்கிட்டேன்.'],
  confirm: ['Delete this item?', 'இதை நீக்கலாமா?'],
  undo: ['Undo', 'செயல்தவிர்'],
  remove: ['Delete', 'நீக்கு'],
  empty: ['No matching items.', 'எதுவும் கிடைக்கல.'],
  more: ['Showing the first ten.', 'முதல் பத்து மட்டும்.'],
  time: [
    'What time? Include AM or PM and repeat the full command.',
    'எத்தனை மணிக்கு? காலை அல்லது மாலை சேர்த்து மறுபடியும் முழுசா சொல்லுங்க.',
  ],
  date: ['Please repeat with a clear future date.', 'தேதியைச் சேர்த்து மறுபடியும் சொல்லுங்க.'],
  title: ['Please repeat with a title.', 'தலைப்போட மறுபடியும் சொல்லுங்க.'],
  change: ['Please specify the exact title and change.', 'தலைப்பையும் மாற்றத்தையும் தெளிவா சொல்லுங்க.'],
  multiple: [
    'Multiple matches. Please use the planner.',
    'ஒன்றுக்கும் மேற்பட்ட பொருத்தங்கள் இருக்கு. பட்டியலில் தேர்வு செய்யுங்க.',
  ],
  changed: [
    'Item changed or linked. Check the planner.',
    'பதிவு மாறியிருக்கு அல்லது இணைக்கப்பட்டிருக்கு. பட்டியலைப் பாருங்க.',
  ],
  missing: ['No exact title match.', 'அந்தத் தலைப்பு கிடைக்கல.'],
  unchanged: ['Already in that state.', 'ஏற்கனவே அப்படித்தான் இருக்கு.'],
  expired: ['Request expired. Check the planner.', 'நேரம் முடிந்தது. பட்டியலைப் பாருங்க.'],
  failed: [
    'Could not verify the result. Check the planner before retrying.',
    'முடிவைச் சரிபார்க்க முடியல. மறுபடியும் முயற்சிக்கும் முன் பட்டியலைப் பாருங்க.',
  ],
  unclear: ['Please repeat one clear command.', 'ஒரு கட்டளையை மட்டும் தெளிவா சொல்லுங்க.'],
};
export function label(key: string, lang: 'en' | 'ta') {
  return (messages[key] ?? messages.unclear!)[lang === 'en' ? 0 : 1];
}
export function reply(answer: Answer, lang: 'en' | 'ta') {
  const { state, intent, items } = answer;
  if (state === 'saved')
    return response(
      intent === 'CREATE_TASK'
        ? 'todo'
        : intent === 'CREATE_NOTE'
          ? 'details'
          : intent === 'CREATE_REPETITIVE_TASK'
            ? 'repetitive'
            : 'reminder',
      lang,
    );
  if (state === 'confirm') return label('confirm', lang) + ' ' + (items?.[0] ?? '');
  if (state === 'results')
    return items?.length
      ? (answer.more ? label('more', lang) + ' ' : '') + items.join('. ')
      : label('empty', lang);
  return label(answer.reason ?? state, lang);
}
