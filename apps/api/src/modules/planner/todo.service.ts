import { Prisma } from '@prisma/client';
import { db, scope, literalSearch } from './repository';
import { currentSlot, latest } from './lifecycle';
import type { Query } from './schema';
import { mapOccurrence } from './mapper';

export async function todo(q: Query) {
  return db.$transaction((tx) => todoPage(tx, q));
}
export async function todoPage(tx: Prisma.TransactionClient, q: Query, includeProgress = true) {
  const pattern = '%' + (q.view ? literalSearch(q.search) : q.search) + '%';
  const match = !q.search
    ? Prisma.empty
    : q.view
      ? Prisma.sql`AND (title ILIKE ${pattern} OR description ILIKE ${pattern})`
      : Prisma.sql`AND title ILIKE ${pattern}`;
  // Apply search before the ordered lock. Other schedules contribute only to progress.
  const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM recurring_tasks WHERE "ownerId"=${scope.ownerId}
      AND deleted_at IS NULL AND NOT is_paused ${match} ORDER BY id FOR UPDATE`;
  const ids = new Set(locked.map((r) => r.id));
  const rules = await tx.recurringTask.findMany({
    where: {
      ...scope,
      id: includeProgress && q.view && q.search ? undefined : { in: [...ids] },
      deletedAt: null,
      isPaused: false,
    },
    include: { occurrences: latest },
  });
  const now = new Date();
  let total = 0,
    completed = 0;
  const missing = [] as NonNullable<ReturnType<typeof currentSlot>>[];
  const slots = rules.flatMap((rule) => {
    const last = rule.occurrences[0];
    const slot = currentSlot(rule, last, now);
    if (!slot) return [];
    total++;
    const existing = slot.occurrenceKey === last?.occurrenceKey;
    if (existing && last?.status === 'completed') completed++;
    if (!ids.has(rule.id)) return [];
    if (!existing) missing.push(slot);
    return [{ parent: rule.id, day: slot.occurrenceKey }];
  });
  if (missing.length)
    await tx.recurringTaskOccurrence.createMany({ data: missing, skipDuplicates: true });

  // Page the merged ordering before fetching descriptions or hydrated task records.
  const sort =
    q.sort === 'priority'
      ? Prisma.sql`priority DESC,`
      : q.sort === 'title'
        ? Prisma.sql`lower(title),`
        : Prisma.empty;
  const keys = await tx.$queryRaw<{ id: string; recurring: boolean }[]>`
      SELECT id,recurring FROM (
        SELECT id,false AS recurring,title,priority,status,created_at FROM tasks
        WHERE "ownerId"=${scope.ownerId} ${match}
        UNION ALL
        SELECT o.id,true,r.title,r.priority,o.status,o.created_at
        FROM jsonb_to_recordset(${JSON.stringify(slots)}::jsonb) AS s(parent uuid,day text)
        JOIN recurring_task_occurrences o ON o.recurring_task_id=s.parent AND o.occurrence_key=s.day
        JOIN recurring_tasks r ON r.id=s.parent WHERE r."ownerId"=${scope.ownerId}
      ) items
      ${q.status ? Prisma.sql`WHERE status=${q.status}::"TaskStatus"` : Prisma.empty}
      ORDER BY ${sort} created_at DESC,id ASC
      LIMIT ${q.limit + 1} OFFSET ${q.offset}`;
  const page = keys.slice(0, q.limit);
  const tasks = await tx.task.findMany({
    where: { ...scope, id: { in: page.filter((k) => !k.recurring).map((k) => k.id) } },
  });
  const occurrences = await tx.recurringTaskOccurrence.findMany({
    where: {
      recurringTask: { ...scope },
      id: { in: page.filter((k) => k.recurring).map((k) => k.id) },
    },
    include: { recurringTask: true },
  });
  const byTask = new Map(
    tasks.map((task) => [task.id, { ...task, source: 'task' as const, sourceId: task.id }]),
  );
  const byOccurrence = new Map(occurrences.map((row) => [row.id, mapOccurrence(row)]));
  // A task may have been removed between selecting its key and reading its details.
  const items = page
    .map((k) => (k.recurring ? byOccurrence : byTask).get(k.id))
    .filter((item) => item !== undefined);
  if (!q.view) return items;
  if (!includeProgress) return { items, hasMore: keys.length > q.limit };
  const counts = await tx.task.groupBy({ by: ['status'], where: scope, _count: true });
  for (const count of counts) {
    total += count._count;
    if (count.status === 'completed') completed += count._count;
  }
  return { items, hasMore: keys.length > q.limit, total, completed };
}
