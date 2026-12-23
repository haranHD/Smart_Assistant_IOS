import type { Kind } from '../planner/model';

export const samples = {
  en: 'Reminder set for tomorrow at 8 AM.',
  ta: 'நாளைக்கு காலை எட்டு மணிக்கு ரிமைண்டர் செட் பண்ணிட்டேன்.',
};
const saved = {
  en: {
    todo: 'Task added.',
    repetitive: 'Repeating task added.',
    details: 'Note saved.',
    reminder: 'Reminder set.',
  },
  ta: {
    todo: 'டாஸ்க் சேர்த்துட்டேன்.',
    repetitive: 'ரிப்பீட் டாஸ்க் சேர்த்துட்டேன்.',
    details: 'நோட் சேவ் பண்ணிட்டேன்.',
    reminder: 'ரிமைண்டர் செட் பண்ணிட்டேன்.',
  },
};

export function response(kind: Kind, language: 'ta' | 'en', data?: unknown): string {
  if (
    kind === 'reminder' &&
    data &&
    typeof data === 'object' &&
    'remindAt' in data &&
    typeof data.remindAt === 'string' &&
    'timezone' in data &&
    typeof data.timezone === 'string'
  ) {
    try {
      const when = new Intl.DateTimeFormat(language === 'ta' ? 'ta-IN' : 'en-IN', {
        timeZone: data.timezone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(data.remindAt));
      return language === 'ta'
        ? when + ' மணிக்கு ரிமைண்டர் செட் பண்ணிட்டேன்.'
        : 'Reminder set for ' + when + '.';
    } catch {
      // A saved reminder can still be acknowledged without a formatted time.
    }
  }
  return saved[language][kind];
}
