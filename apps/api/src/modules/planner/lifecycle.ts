import type { Prisma, RecurringTask, RecurringTaskOccurrence } from '@prisma/client';
import { scope, key } from './repository';
import { due, localStamp } from './recurrence';

export const activeRule = (id: string) => ({ ...key(id), deletedAt: null });
export const latest = { orderBy: { occurrenceKey: 'desc' as const }, take: 1 };
export const localDay = (now: Date, timezone: string) => localStamp(now, timezone).slice(0, 10);

// Serialize status changes, reminder links and deletion against the same parent.
export async function lockRule(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM recurring_tasks WHERE id=${id}::uuid AND "ownerId"=${scope.ownerId} FOR UPDATE`;
  return tx.recurringTask.findUniqueOrThrow({
    where: activeRule(id),
    include: { occurrences: latest },
  });
}
export function currentSlot(
  rule: RecurringTask,
  last: RecurringTaskOccurrence | undefined,
  now: Date,
) {
  if (rule.deletedAt || rule.isPaused) return;
  const today = due(rule, now)[0];
  if (!today) return;
  if (rule.continuous && last) {
    // An occurrence's key is its original day. A late completion belongs to the
    // local day of the action, even when its pending row is several days old.
    if (
      last.status === 'pending' ||
      (last.completedAt && localDay(last.completedAt, rule.timezone) >= today.occurrenceKey)
    ) {
      return {
        recurringTaskId: rule.id,
        occurrenceKey: last.occurrenceKey,
        scheduledFor: last.scheduledFor,
      };
    }
  }
  return today;
}
