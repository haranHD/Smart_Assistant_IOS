import { tanglish } from './tanglish';

// Extract the action only when the whole clause matches a known command.
// In particular, never turn a negative request into a positive action.
function actionPhrase(sentence: string) {
  const clause = tanglish(sentence)
    .replace(
      /^(?:(?:please|நான்|நாளைக்கு|நாளை|இன்னிக்கு|இன்று|காலை|மாலை|tomorrow|today|morning|evening|naan|naalaiku|nalai|kaalai|maalai|\d{1,2}(?::\d\d)?\s*(?:am|pm|மணிக்கு|manikku))[,\s]+)+/i,
      '',
    )
    .replace(/[, ]+(?:என்று|னு|nu)\s+task\s+add\s+பண்ண(?:ிரு|ிடு|ுங்க|ு|ணும்)$/i, '');
  if (/(?:\b(?:not|never|don't|vendam|venam)\b|வேண்டாம்|கூடாது|பண்ணாத)/i.test(clause)) return;
  const action =
    /^(.+?)\s+(call|check|review|send|update|submit|attend|finish|prepare|email|complete|schedule)\s+(?:பண்ண(?:ணும்|னும்|ு|ிரு|ிடு|ுங்க|வும்| வேண்டும்)|pannanum|pananum|pannum|pannunga)$/i.exec(
      clause,
    );
  if (action) {
    const object = action[1]!.replace(/(?:-?(?:க்கு|ஐ)|[ -](?:ku|kku|ah))$/i, '').trim();
    if (object) return action[2]! + ' ' + object;
  }
  const direct =
    /^(?:please\s+)?(?:create|add|make)\s+(?:a\s+)?(?:new\s+)?task\s+(?:to|called|for|named)\s+(.+)$/i.exec(
      clause,
    );
  if (direct) return direct[1];
  const tamil = /^(.+?)\s+(?:அழைக்க|அழைக்கவும்|அழைக்கணும்)(?:\s+வேண்டும்)?$/.exec(clause);
  if (tamil) return tamil[1] + ' அழைக்கவும்';
  if (/^task\s+\d+(?:-ஐ)?\s+add\s+பண்ண/i.test(clause)) return clause;
}

// Keep the transcript intact. Only shorten the suggested title.
export function voiceTask(text: string) {
  const description = text.trim();
  const first = description.replace(/\s+/g, ' ').split(/[.!?](?:\s|$)/)[0] || description;
  const sentence = actionPhrase(first) ?? first;
  const numbered =
    /^task\s+(\d+)(?:-ஐ|\s*ah)?\s+add\s+(?:பண்ணிரு|பண்ணிடு|பண்ணு|பண்ணுங்க|பண்ணணும்|panniru|pannidu|pannu|pannunga|pannanum)[.!?]*$/i.exec(
      sentence,
    );
  if (numbered) return { title: 'Task ' + numbered[1], description };
  const action =
    sentence
      .replace(/^(?:நாளைக்கு|இன்னிக்கு|naalaikku|nalaiku|inniku)[,\s]+/i, '')
      .replace(
        /^(?:(?:hey|okay|ok|please|can you|could you|remind me to|i (?:need|have|want) to|we (?:need|have) to|(?:add|create) a task to|today|tomorrow|this (?:morning|afternoon|evening)|நான்|நாம்|இன்று|நாளை|தயவுசெய்து)[,\s]+)+/i,
        '',
      )
      .replace(
        /\s+(?:because|so that|and then|tomorrow|today|tonight|(?:at|by|before|after) (?=\d|noon|midnight|tomorrow|today))(?:\b|$).*$/i,
        '',
      )
      .replace(/[,\s;:]+$/, '')
      .trim() || sentence.trim();
  const words = action.split(/\s+/).slice(0, 6);
  while (
    words.length > 1 &&
    (words.join(' ').length > 52 ||
      /^(?:and|the|of|a|for|to|or|at|on|with)$/i.test(words[words.length - 1]!))
  )
    words.pop();
  const short = Array.from(words.join(' ')).slice(0, 52).join('');
  return { title: short.replace(/^[a-z]/, (letter) => letter.toUpperCase()), description };
}

export function taskIntent(text: string) {
  const value = text.trim().replace(/[.!?]+$/, '');
  if (saveWords.test(value)) return 'needAction';
  if (
    /\b(?:remind me|set (?:a )?reminder|reminder (?:set|add|vai))\b|நினைவூட்டு|நினைவூட்டல்/i.test(
      value,
    )
  )
    return 'reminderRequest';
  if (
    /^(?:please\s+)?(?:delete|remove|complete|cancel|rename|edit)\s+(?:the\s+)?task\b|^task\s+\d+.*\b(?:delete|remove|complete|cancel|edit)\b|^(?:don't|do not)\s+(?:add|create)\b/i.test(
      value,
    )
  )
    return 'changeRequest';
  if (
    !value ||
    /^(?:(?:please|add|create|a|new|task|ah|pannu|panniru|பண்ணு|பண்ணிரு|to|called|named|ஒரு|பணி|சேர்|சேர்க்கவும்)[,\s]*)+$/i.test(
      value,
    )
  )
    return 'needAction';
  return 'reviewTask';
}

// A command belongs at the boundary of a completed utterance. "Save money"
// and "don't save" are ordinary dictation, not authorization to create a task.
const saveWords =
  /^(?:please\s+)?(?:save|சேவ்|சேமி|சேமிக்கவும்)(?:\s+(?:it|this|this task|the task|பண்ணு|பண்ணுங்க|பண்ணிடு|பண்ணிரு|பண்ணவும்|pannu|panniru|pannunga))?(?:\s+please)?$/i;
export function saveCommand(text: string, previous = '') {
  const value = text.trim().replace(/[.!,;:\s]+$/, '');
  if (
    !value ||
    /[?？]$/.test(value) ||
    /\b(?:don't|don’t|never|not|no|avoid|cancel|vendam|venam|vendaam)\b|வேண்டாம்|பண்ணாத|சேமிக்காத/i.test(
      value,
    )
  )
    return;
  const prefix =
    /^(?:please\s+)?save\s+(?:(?:this|a|the)\s+)?task(?:\s+(?:to|called|named))?[\s:,-]+(.+)$/is.exec(
      value,
    );
  let body = prefix?.[1];
  if (saveWords.test(value)) body = previous;
  if (body === undefined) {
    const tail = /(?:^|[\s,;.!])((?:please\s+)?(?:save|சேவ்|சேமி|சேமிக்கவும்)(?:\s+\S+){0,4})$/i.exec(
      value,
    );
    if (!tail || !saveWords.test(tail[1]!)) return;
    body = value
      .slice(0, value.length - tail[1]!.length)
      .replace(/(?:^|\s)(?:and|then|and then|please|அப்புறம்|என்று|னு|nu)\s*$/i, '')
      .replace(/[,;:\s]+$/, '');
  }
  const description = body.trim();
  if (
    !/[\p{L}\p{N}]/u.test(description) ||
    description.length > 10000 ||
    taskIntent(description) !== 'reviewTask' ||
    saveWords.test(description) ||
    /^(?:can|could|should|would|how|what|where|when|why|did)\s|(?:நீக்கு)|\b(?:delete|cancel|remove|rename)\b/i.test(
      description,
    )
  )
    return;
  return voiceTask(description);
}
