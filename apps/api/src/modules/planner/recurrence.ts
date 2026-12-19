import type { RecurringTask } from '@prisma/client';
export const dateKey = (d: Date) => d.toISOString().slice(0, 10);
const day = 86400000;
export function localStamp(date: Date, timeZone: string) {
  const f = new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return f.format(date).replace(' ', 'T');
}
export function instant(key: string, time: string, zone: string) {
  const wall = Date.parse(key + 'T' + time + 'Z');
  const offset = (at: number) => Date.parse(localStamp(new Date(at), zone) + 'Z') - at;
  const first = wall - offset(wall - day);
  const second = wall - offset(first);
  return new Date(Math.max(first, second));
}
type Rule = Pick<
  RecurringTask,
  'frequency' | 'interval' | 'startDate' | 'endDate' | 'weekdays' | 'isPaused'
>;
export function applies(rule: Rule, date: Date) {
  const { startDate: start, endDate, frequency, interval, weekdays } = rule;
  if (rule.isPaused || date < start || (endDate && date > endDate)) return false;
  const elapsed = (date.getTime() - start.getTime()) / day;
  if (frequency === 'MONTHLY') {
    const months =
      (date.getUTCFullYear() - start.getUTCFullYear()) * 12 +
      date.getUTCMonth() -
      start.getUTCMonth();
    const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
    return months % interval === 0 && date.getUTCDate() === Math.min(last, start.getUTCDate());
  }
  if (frequency === 'WEEKLY')
    return (
      Math.floor((elapsed + start.getUTCDay()) / 7) % interval === 0 &&
      (weekdays.length
        ? weekdays.includes(date.getUTCDay())
        : date.getUTCDay() === start.getUTCDay())
    );
  return elapsed % interval === 0;
}
export function due(rule: RecurringTask, now: Date, lookback = 0) {
  const today = Date.parse(localStamp(now, rule.timezone).slice(0, 10));
  const dates = [];
  for (let i = 0; i <= lookback; i++) {
    const date = new Date(today - i * day);
    if (applies(rule, date))
      dates.push({
        recurringTaskId: rule.id,
        occurrenceKey: dateKey(date),
        scheduledFor: instant(dateKey(date), rule.scheduledTime ?? '00:00', rule.timezone),
      });
  }
  return dates;
}
