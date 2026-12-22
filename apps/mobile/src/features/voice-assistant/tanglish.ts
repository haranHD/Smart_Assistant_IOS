// Pronunciation hints for the Tamil-only Piper voices. Never save these in the transcript.
const pronunciation = new Map(
  Object.entries({
    task: 'டாஸ்க்',
    call: 'கால்',
    client: 'கிளையன்ட்',
    meeting: 'மீட்டிங்',
    report: 'ரிப்போர்ட்',
    add: 'ஆட்',
    project: 'ப்ராஜெக்ட்',
    email: 'ஈமெயில்',
    update: 'அப்டேட்',
    check: 'செக்',
    reminder: 'ரிமைண்டர்',
  }),
);

export function forTamilVoice(text: string) {
  const spoken = text.replace(
    /\b[a-z]+\b/gi,
    (word) => pronunciation.get(word.toLowerCase()) ?? word,
  );
  return spoken.length <= 300 ? spoken : text;
}

// Only rewrite complete words. Keep names, dates and unknown speech intact.
const words: Record<string, string> = {
  டாஸ்க்: 'task',
  டாஸ்க: 'task',
  டாஸ்க்கு: 'task-க்கு',
  கிளையன்ட்: 'client',
  கிளையண்ட்: 'client',
  மீட்டிங்: 'meeting',
  ரிப்போர்ட்: 'report',
  மெயில்: 'mail',
  அப்டேட்: 'update',
  செக்: 'check',
  ப்ராஜெக்ட்: 'project',
  ப்ராஜக்ட்: 'project',
  panniru: 'பண்ணிரு',
  pannidu: 'பண்ணிடு',
  pannu: 'பண்ணு',
  pannanum: 'பண்ணணும்',
  pannunga: 'பண்ணுங்க',
  naalaikku: 'நாளைக்கு',
  nalaiku: 'நாளைக்கு',
  inniku: 'இன்னிக்கு',
};
const numbers: Record<string, string> = {
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  ஒன்று: '1',
  இரண்டு: '2',
  மூன்று: '3',
  நான்கு: '4',
  நாலு: '4',
  ஃபோர்: '4',
  ஐந்து: '5',
  ஆறு: '6',
  ஏழு: '7',
  எட்டு: '8',
  ஒன்பது: '9',
  பத்து: '10',
};
export function tanglish(text: string) {
  return text
    .normalize('NFC')
    .replace(/[a-zA-Z0-9_\u0B80-\u0BFF]+/g, (word) => {
      const key = word.toLowerCase();
      return Object.prototype.hasOwnProperty.call(words, key) ? words[key]! : word;
    })
    .replace(
      /(^|\s)(கால்|ஆட்|அட்|ஏட்)\s*(?=பண்ண)/g,
      (_, space, word) => space + (word === 'கால்' ? 'call ' : 'add '),
    )
    .replace(/\btask\s+([a-z]+|[\u0B80-\u0BFF]+)(?=\s|[.,!?]|$)/gi, (match, word) =>
      Object.prototype.hasOwnProperty.call(numbers, word.toLowerCase())
        ? 'task ' + numbers[word.toLowerCase()]
        : match,
    )
    .replace(/^task\s+(\d+),?\s+ஆட்டுப்\s+(?=பண்ணிரு[.!?]*$)/i, 'task $1-ஐ add ')
    .replace(/(\btask\s+\d+)\s*-?\s*(?:ah|ஆ|ஐ)(?=\s+add(?:\s|$))/gi, '$1-ஐ');
}
