import { instant, localStamp } from '../planner/recurrence';

export const intents = [
  'CREATE_TASK',
  'CREATE_REPETITIVE_TASK',
  'CREATE_NOTE',
  'CREATE_REMINDER',
  'LIST_PENDING_TASKS',
  'LIST_COMPLETED_TASKS',
  'LIST_REMINDERS',
  'SEARCH_TASKS',
  'SEARCH_NOTES',
  'READ_NOTE',
  'COMPLETE_TASK',
  'REOPEN_TASK',
  'UPDATE_TASK',
  'UPDATE_REMINDER',
  'DELETE_TASK',
  'DELETE_NOTE',
  'DELETE_REMINDER',
  'UNKNOWN_INTENT',
] as const;
export type Intent = (typeof intents)[number];
export type Command = {
  intent: Intent;
  title: string;
  description?: string;
  priority?: string;
  time?: string;
  date?: string;
  daily?: boolean;
  remindAt?: string;
  change?: string;
  reason?: string;
};
const unknown = (reason = 'unclear'): Command => ({ intent: 'UNKNOWN_INTENT', title: '', reason });
const clean = (s: string) => s.replace(/^[ ,.!?]+|[ ,.!?]+$/g, '').replace(/\s+/g, ' ');
const dayWords =
  /(?:^|\s)(today|inna?i?k+u|inniku|இன்னைக்கு|இன்று|tomorrow|na+a?la+i?k+u|நாளை(?:க்கு)?|(?:next|adutha|அடுத்த)\s+(?:monday|திங்கள்(?:கிழமை)?))(?=\s|$)/gi;
const hours = [
  'one oru ஒன்று ஒரு',
  'two rendu இரண்டு ரெண்டு',
  'three moonu மூன்று மூணு',
  'four naalu நான்கு நாலு',
  'five anju ஐந்து அஞ்சு',
  'six aaru ஆறு',
  'seven ezhu ஏழு',
  'eight ettu எட்டு',
  'nine onbathu ஒன்பது',
  'ten pathu பத்து',
  'eleven பதினொன்று',
  'twelve பன்னிரண்டு',
];
const numberWords = new Map(
  hours.flatMap((set, i) => set.split(' ').map((w) => [w, i + 1] as const)),
);
const clock = new RegExp(
  '(?:^|\\s)(?:at\\s+)?(\\d{1,2}|' +
    [...numberWords.keys()].join('|') +
    ')(?:[:.](\\d{2}))?\\s*(am|pm|மணிக்கு|manikku|mani|மணி)?(?=\\s|$)',
  'gi',
);

function schedule(raw: string, zone: string, now: Date, reminder: boolean): Command {
  let text = ' ' + raw + ' ';
  const daily = /(?:^|\s)(daily|every\s*day|dinamum|தினமும்|தினசரி)(?=\s|$)/i;
  const repeat = daily.test(text);
  text = text.replace(daily, ' ');
  const days = [...text.matchAll(dayWords)];
  if (
    days.length > 1 ||
    (days.length && repeat) ||
    /(?:^|\s)(?:next|yesterday|tonight|after|weekend|later|weekly|monthly|every|sunday|monday|tuesday|wednesday|thursday|friday|saturday|நேற்று|அடுத்த|வாரம்|மாதம்)(?=\s|$)/i.test(
      text.replace(dayWords, ' '),
    )
  )
    return unknown('date');
  const today = localStamp(now, zone).slice(0, 10);
  const date = new Date(today);
  const word = days[0]?.[1] ?? '';
  if (/tomorrow|^na|நாளை/i.test(word)) date.setUTCDate(date.getUTCDate() + 1);
  if (/monday|திங்கள்/i.test(word))
    date.setUTCDate(date.getUTCDate() + ((8 - date.getUTCDay()) % 7 || 7));
  text = text.replace(dayWords, ' ');
  const periods = [
    ...text.matchAll(/(?:^|\s)(morning|kaalai|காலை|evening|maalai|மாலை|night|இரவு)(?=\s|$)/gi),
  ];
  if (periods.length > 1) return unknown('time');
  const period = periods[0]?.[1];
  if (period) text = text.replace(period, ' ');
  const times = [...text.matchAll(clock)];
  if (times.length > 1) return unknown('time');
  let time: string | undefined;
  const match = times[0];
  if (match) {
    const h = match[1]!.toLowerCase(),
      minutes = match[2] ?? '00',
      suffix = match[3]?.toLowerCase();
    const hour = numberWords.get(h) ?? Number(h);
    const pm = period ? !/morning|kaalai|காலை/i.test(period) : undefined;
    const marker = suffix === 'am' || suffix === 'pm' ? suffix === 'pm' : undefined;
    if (
      (pm !== undefined && marker !== undefined && pm !== marker) ||
      +minutes > 59 ||
      hour > 23 ||
      ((pm ?? marker) !== undefined && (!hour || hour > 12)) ||
      ((pm ?? marker) === undefined && !((hour > 12 || hour === 0) && match[2])) ||
      (period && hour === 12 && marker === undefined)
    )
      return unknown('time');
    const resolved = (pm ?? marker) === undefined ? hour : (hour % 12) + ((pm ?? marker) ? 12 : 0);
    time = String(resolved).padStart(2, '0') + ':' + minutes;
    text = text.replace(clock, ' ');
  } else if (reminder) return unknown('time');
  if (!word && !repeat && reminder) return unknown('date');
  const day = date.toISOString().slice(0, 10);
  const title = clean(
    text.replace(/\b(?:at|for|on|to)\b\s*$/i, '').replace(/^\s*(?:(?:for|to|on)\s+)+/i, ''),
  );
  if (
    /\b(?:am|pm|noon|midnight|afternoon|hours?|minutes?|days?|weeks?|instead|except|daily|before|past)\b|மணி|நிமிடம்|ஒவ்வொரு|தினமும்|[0-9]:/i.test(
      title,
    )
  )
    return unknown('time');
  const result: Command = {
    intent: reminder ? 'CREATE_REMINDER' : 'CREATE_REPETITIVE_TASK',
    title,
    daily: repeat,
  };
  if (time) {
    const at = instant(day, time, zone);
    const stamp = day + 'T' + time;
    if (
      localStamp(at, zone) !== stamp ||
      [-60, -30, 30, 60].some((n) => localStamp(new Date(+at + n * 60000), zone) === stamp)
    )
      return unknown('time');
    if (reminder && !repeat && at <= now) return unknown('date');
    result.time = time;
    result.remindAt = at.toISOString();
  }
  if (word) result.date = day;
  if (period && !time) result.description = period;
  return result;
}

export function parseCommand(input: string, zone: string, now = new Date()): Command {
  const raw = clean(
    input
      .normalize('NFC')
      .replace(/a\.m\./gi, 'am')
      .replace(/p\.m\./gi, 'pm')
      .replace(/^please\s+/i, '')
      .replace(/’/g, "'"),
  );
  if (
    /\b(?:don't|dont|no|stop|ignore|avoid|shouldn't|whether|pannanuma|venam|pannatha)\b|வேணா|வேண்டா|செய்யாத|வைக்காத|பண்ணலாமா|சேர்க்காத/i.test(
      raw,
    ) ||
    /[.,!?]\s*(?:add|create|save|delete|remove|update|set|remind|complete|reopen)\b/i.test(raw) ||
    /(?:மற்றும்|அப்புறம்)\s+/u.test(raw)
  )
    return unknown();
  if (
    !raw ||
    /\b(?:don'?t|not|cancel|instead|maybe|if|unless|or|vendam|vena|illai|never|and then)\b|வேண்டாம்|வெண்டாம்|வேணாம்|பண்ணாத|அல்லது|பிறகு|[;\n]/i.test(
      input,
    ) ||
    /\b(?:and|then)\s+(?:add|create|set|delete|update|remind|complete|read|reopen)\b/i.test(raw)
  )
    return unknown();
  const note = raw.match(
    /^(?:(?:create|add|save|make|write)\s+(?:a\s+)?(?:note|நோட்|குறிப்பு)|(?:note|நோட்|குறிப்பு)\s+(?:add|save|சேவ்|சேர்|எழுது|ஆட்)(?:\s+(?:pannu|பண்ணு))?)(?:\s+called)?[ ,:]+(.+)$/i,
  );
  if (note && !input.includes('?')) {
    const content = clean(note[1]!);
    return content && !/^(?:pannu|பண்ணு|please|this|it)$/i.test(content)
      ? { intent: 'CREATE_NOTE', title: content.slice(0, 100), description: content }
      : unknown('title');
  }
  let text = clean(
    raw
      .replace(/[,]+/g, ' ')
      .replace(/^mark (.+?) (?:as )?(?:done|completed|complete)$/i, 'complete $1')
      .replace(/^mark (.+?) (?:as )?(?:pending|incomplete)$/i, 'reopen $1')
      .replace(/^what (?:are )?my (pending|completed) tasks(?: for today)?$/i, 'show $1 tasks')
      .replace(/\bto[- ]?do\b/gi, 'task')
      .replace(/(?:^|\s)(டாஸ்க்(?:கள்|ஸ்)?|பணி(?:கள்)?|வேலை(?:கள்)?)(?=\s|$)/g, ' task')
      .replace(/(?:ரிமைண்டர்(?:கள்|ஸ்)?|நினைவூட்டல்(?:கள்)?)/g, 'reminder')
      .replace(/(?:குறிப்புகள்|குறிப்பு|நோட்(?:ஸ்)?)/g, 'note')
      .replace(/(?:^|\s)(?:தேடு|கண்டுபிடி|thed[uU])(?=\s|$)/g, ' search')
      .replace(/(?:^|\s)(?:படி|வாசி|padi)(?=\s|$)/gi, ' read')
      .replace(/(?:^|\s)(?:அழி|நீக்கு|டெலீட்|neeku)(?=\s|$)/gi, ' delete')
      .replace(/(?:^|\s)(?:மாற்று|மாத்து|maathu|அப்டேட்)(?=\s|$)/gi, ' update')
      .replace(/(?:^|\s)(?:மீண்டும் திற|ரீஓபன்)(?=\s|$)/g, ' reopen')
      .replace(/(?:^|\s)(?:முடி|முடிச்சிடு|கம்ப்ளீட்|mudi)(?=\s|$)/gi, ' complete')
      .replace(/(?:^|\s)(?:முடிந்த|முடித்த|முடிஞ்ச|முடிக்கப்பட்ட)(?=\s|$)/g, ' completed')
      .replace(/(?:^|\s)(?:நிலுவையில் உள்ள|நிலுவை|பெண்டிங்)(?=\s|$)/g, ' pending')
      .replace(/(?:^|\s)(?:காட்டு|சொல்லு|kaatu|kattu|என்ன|எவை|enna)(?=\s|$)/gi, ' show')
      .replace(/(?:^|\s)(?:சேர்|ஆட்|உருவாக்கு)(?=\s|$)/g, ' add')
      .replace(/(?:^|\s)(?:வை|செட்|வைக்கவும்)(?=\s|$)/g, ' set')
      .replace(/(?:^|\s)(?:பண்ணு|pannu|பண்ணுங்க|pannunga)$/i, ''),
  );
  if (
    /^(?:(?:show|list|my|the|what are|all|me|today'?s?|innaiku|innaikku|இன்று|இன்னைக்கு|pending|completed|tasks?|reminders?)\s*)+$/i.test(
      text,
    )
  ) {
    if (/\breminders?\b/i.test(text) && !/\btasks?\b/i.test(text) && !text.match(dayWords))
      return { intent: 'LIST_REMINDERS', title: '' };
    if (/\btasks?\b/i.test(text) && !/\breminders?\b/i.test(text)) {
      const done = /\bcompleted\b/i.test(text);
      if (done && /\bpending\b/i.test(text)) return unknown();
      if (done || /\b(?:pending|show|list)\b/i.test(text))
        return { intent: done ? 'LIST_COMPLETED_TASKS' : 'LIST_PENDING_TASKS', title: '' };
    }
  }
  const modules = [...text.matchAll(/\b(tasks?|reminders?|notes?)\b/gi)];
  if (modules.length > 1) return unknown();
  const module = modules[0]?.[1]?.toLowerCase().replace(/s$/, '');
  const ops = [
    ...text.matchAll(
      /\b(search|find|read|delete|remove|complete|reopen|update|rename|change|reschedule)\b/gi,
    ),
  ];
  if (ops.length) {
    if (ops.length > 1 || !module || /\b(add|create|set)\b/i.test(text)) return unknown();
    const op = ops[0]![1]!.toLowerCase();
    if (!/^(search|find|read)$/.test(op) && input.includes('?')) return unknown();
    const title = clean(
      text
        .replace(ops[0]![0], ' ')
        .replace(/\b(tasks?|reminders?|notes?)\b/i, ' ')
        .replace(/^\s*(?:the|my|for|named|called)\s+/i, ''),
    );
    if (!title || /^(all|everything|எல்லாம்)$/i.test(title)) return unknown('title');
    if (op === 'delete' || op === 'remove')
      return {
        intent:
          module === 'note' ? 'DELETE_NOTE' : module === 'task' ? 'DELETE_TASK' : 'DELETE_REMINDER',
        title,
      };
    if (op === 'read' && module === 'note') return { intent: 'READ_NOTE', title };
    if ((op === 'search' || op === 'find') && module !== 'reminder')
      return {
        intent: module === 'task' ? 'SEARCH_TASKS' : 'SEARCH_NOTES',
        title: clean(title.replace(/^for\s+/i, '')),
      };
    if ((op === 'complete' || op === 'reopen') && module === 'task')
      return { intent: op === 'complete' ? 'COMPLETE_TASK' : 'REOPEN_TASK', title };
    if (!/^(update|rename|change|reschedule)$/.test(op)) return unknown();
    const parts = title.split(/\s+(?:to|as|ஆக|nu|க்கு)\s+/i);
    if (parts.length !== 2 || !parts[0] || !parts[1]) return unknown('change');
    if (module === 'task') return { intent: 'UPDATE_TASK', title: parts[0], change: parts[1] };
    if (module === 'reminder') {
      const parsed = schedule(parts[1], zone, now, true);
      if (parsed.reason) return parsed;
      if (parsed.title || parsed.daily) return unknown('change');
      return { ...parsed, title: parts[0], intent: 'UPDATE_REMINDER' };
    }
    return unknown();
  }
  if (
    input.includes('?') ||
    /\b(?:why|how|can|should|could|would|show|list|what|when)\b/i.test(text)
  )
    return unknown();
  const priority = text.match(/\b(high|normal|low)\s+priority\b/i);
  if (priority) text = clean(text.replace(priority[0], ' '));
  const reminder = module === 'reminder' || /^remind me\b/i.test(text) || /நினைவூட்டு$/.test(text);
  const daily = /(?:^|\s)(daily|every\s*day|தினமும்|தினசரி|dinamum)(?=\s|$)/i.test(text);
  const action = /^(?:add|create|make|set|schedule)\s+(?:a\s+|an\s+)?/i;
  const tail = /\s+(?:add|create|set)(?:\s+(?:pannu|பண்ணு))?$/i;
  const explicit = action.test(text) || tail.test(text);
  let body = clean(
    text
      .replace(action, '')
      .replace(tail, '')
      .replace(/^remind me(?:\s+to)?\s+/i, '')
      .replace(/நினைவூட்டு$/, '')
      .replace(/\b(task|reminder)\b/i, ' ')
      .replace(/^\s*(?:to|called|for|named)\s+/i, ''),
  );
  const call = body.match(
    /^(.+?)(?:\s+ku|\s+kku|க்கு)?\s+(?:call|கால்)\s+(?:pannanum|pannanuma|பண்ணணும்|பண்ணனும்|பண்ண வேண்டும்)$/i,
  );
  if (call && !reminder && !daily) {
    const name = call[1]!.replace(/ு$/u, '்');
    body = (/[அ-ஹ]/.test(name) ? 'கால் ' : 'Call ') + name;
  }
  if (!body || /^(?:to|a|me|for|set|add|create|task|reminder|note|it|this)$/i.test(body))
    return unknown('title');
  if (reminder) {
    if (
      priority ||
      /\b(?:add|create|set|remind)\b/i.test(body) ||
      (!explicit && !/^remind me\b/i.test(text) && !/நினைவூட்டு$/.test(text))
    )
      return unknown();
    const result = schedule(body, zone, now, true);
    return !result.reason && !result.title ? unknown('title') : result;
  }
  if (module === 'note' || (!call && (!explicit || module !== 'task'))) return unknown();
  if (/\b(?:create|set|add|schedule|make)\b/i.test(body)) return unknown();
  if (daily) {
    const result = schedule(body, zone, now, false);
    return !result.reason && !result.title
      ? unknown('title')
      : { ...result, priority: priority?.[1]?.toLowerCase() };
  }
  if (
    /\b(weekly|monthly|tomorrow|today|naalaiku|every|next|repetitive|recurring|at \d+)\b|நாளை|இன்று|மணிக்கு|வாரம்/i.test(
      body,
    )
  )
    return unknown('date');
  const [title, description] = body.split(/\s+(?:description|விவரம்)\s+/i);
  return {
    intent: 'CREATE_TASK',
    title: title!,
    description,
    priority: priority?.[1]?.toLowerCase(),
  };
}
