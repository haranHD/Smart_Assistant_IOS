import type { RecurringTaskOccurrence, RecurringTask } from '@prisma/client';
export function mapOccurrence(o: RecurringTaskOccurrence & { recurringTask: RecurringTask }) {
  const { title, description, priority } = o.recurringTask;
  return {
    source: 'occurrence' as const,
    sourceId: o.recurringTaskId,
    timezone: o.recurringTask.timezone,
    id: o.id,
    recurringTaskId: o.recurringTaskId,
    title,
    description,
    priority,
    status: o.status,
    createdAt: o.createdAt,
    occurrenceKey: o.occurrenceKey,
  };
}
