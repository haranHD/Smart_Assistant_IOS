import { z } from 'zod';
export type Kind = 'reminder' | 'details' | 'todo' | 'repetitive';
export interface Item {
  id: string;
  title: string;
  description?: string;
  priority?: string;
  status?: string;
  taskId?: string;
  remindAt?: string;
  updatedAt?: string;
  isRecurring?: boolean;
  isEnabled?: boolean;
  task?: { status: string };
  recurringTask?: { isPaused: boolean };
  content?: string;
  isPinned?: boolean;
  frequency?: string;
  continuous?: boolean;
  sourceId?: string;
  timezone?: string;
  isPaused?: boolean;
  occurrenceKey?: string;
  recurringTaskId?: string;
  source?: string;
}
export const paths: Record<Kind, string> = {
  reminder: 'reminders',
  details: 'notes',
  todo: 'tasks',
  repetitive: 'repetitive-tasks',
};
export function failureMessage(status?: number) {
  switch (status) {
    case 400:
    case 422:
      return 'badInput';
    case 401:
    case 403:
      return 'noAccess';
    case 404:
      return 'missingItem';
    case 409:
      return 'conflict';
    case 429:
      return 'slowDown';
    default:
      return status && status >= 500 ? 'serverFailure' : 'failed';
  }
}

export function linkOptions(rows: Item[], offset = 0, hasMore = false) {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.title, (counts.get(row.title) ?? 0) + 1);
  return rows.map((row, index) => ({
    ...row,
    label:
      !offset && !hasMore && counts.get(row.title) === 1
        ? row.title
        : [row.title, row.description?.trim().slice(0, 60), '#' + (offset + index + 1)]
            .filter(Boolean)
            .join(' · '),
  }));
}

function wallTime(date: Date, timeZone: string) {
  return date.toLocaleString('sv-SE', { timeZone }).slice(0, 16);
}

// The API stores an instant. Daily triggers use only its clock time in the saved zone.
// If today's clock skips this minute, use the next valid day as the anchor.
function dailyInstant(time: string, zone: string) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error();
  const day = wallTime(new Date(), zone).slice(0, 10);
  const target = Date.parse(day + 'T' + time + ':00Z');
  for (let i = 0; i < 2; i++) {
    const wall = target + i * 86400000;
    let instant = wall;
    for (let step = 0; step < 3; step++) {
      const local = Date.parse(wallTime(new Date(instant), zone).replace(' ', 'T') + ':00Z');
      if (local === wall) return new Date(instant);
      instant += wall - local;
    }
  }
  throw Error();
}
export const initial = (row?: Item) => ({
  link: row?.taskId
    ? 'tasks/' + row.taskId
    : row?.recurringTaskId
      ? 'repetitive-tasks/' + row.recurringTaskId
      : '',
  repeat: row?.isRecurring ? 'DAILY' : 'once',
  timezone:
    row?.isRecurring && row.timezone
      ? row.timezone
      : Intl.DateTimeFormat().resolvedOptions().timeZone,
  when:
    row?.isRecurring && row.remindAt
      ? wallTime(
          new Date(row.remindAt),
          row.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
        ).slice(11)
      : new Date(row?.remindAt ?? Date.now() + 3600000).toLocaleString('sv-SE').slice(0, 16),
  title: row?.title ?? '',
  description: row?.content ?? row?.description ?? '',
  priority: row?.priority ?? 'normal',
});
export type Draft = ReturnType<typeof initial>;
export function payload(kind: Kind, d: Draft, editing = false) {
  const title = z.string().trim().min(1).max(255).parse(d.title);
  if (kind === 'reminder') {
    const daily = d.repeat === 'DAILY';
    const date = daily ? dailyInstant(d.when, d.timezone) : new Date(d.when.replace(' ', 'T'));
    if (
      !daily &&
      (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(d.when) ||
        date.toLocaleString('sv-SE').slice(0, 16) !== d.when ||
        date.getTime() <= Date.now())
    )
      throw Error();
    return {
      title,
      description: z.string().max(10000).parse(d.description),
      remindAt: date.toISOString(),
      timezone: daily ? d.timezone : Intl.DateTimeFormat().resolvedOptions().timeZone,
      isRecurring: d.repeat === 'DAILY',
      taskId: d.link.startsWith('tasks/') ? d.link.split('/')[1] : null,
      recurringTaskId: d.link.startsWith('repetitive-tasks/') ? d.link.split('/')[1] : null,
    };
  }
  if (kind === 'details') return { title, content: z.string().max(100000).parse(d.description) };
  return {
    title,
    description: z.string().max(10000).parse(d.description),
    priority: d.priority,
    ...(kind === 'repetitive' && !editing
      ? { timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
      : {}),
  };
}
export function state(kind: Kind, row: Item) {
  if (kind === 'reminder')
    return {
      active: !!row.isEnabled,
      label: row.isEnabled ? 'enabled' : 'disabled',
      path: 'reminders/' + row.id + '/status',
      body: { isEnabled: !row.isEnabled },
    };
  if (kind === 'details')
    return {
      active: !!row.isPinned,
      label: row.isPinned ? 'pinned' : 'unpinned',
      path: 'notes/' + row.id + '/pin',
      body: { isPinned: !row.isPinned },
    };
  if (kind === 'repetitive')
    return {
      active: !row.isPaused,
      label: row.isPaused ? 'paused' : 'active',
      path: paths[kind] + '/' + row.id + '/status',
      body: { isPaused: !row.isPaused },
    };
  const done = row.status === 'completed';
  return {
    active: done,
    label: done ? 'completed' : 'pending',
    path:
      row.source === 'occurrence'
        ? 'repetitive-tasks/' + row.recurringTaskId + '/occurrences/' + row.id + '/status'
        : paths[kind] + '/' + row.id + '/status',
    body: { status: done ? 'pending' : 'completed' },
  };
}
