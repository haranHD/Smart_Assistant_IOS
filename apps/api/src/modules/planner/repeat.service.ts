import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { db, page, search, scope } from './repository';
import { resource, route } from './controller';
import { id, query, status, task } from './schema';
import { completion } from './tasks.service';
import { sendSuccess } from '../../common/responses/api-response';
import { activeRule, localDay, lockRule, currentSlot } from './lifecycle';
import { AppError } from '../../common/errors/app-error';
import { ERROR_CODES } from '@smart-note/contracts';
export const timezone = z
  .string()
  .max(64)
  .refine((v) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: v });
      return true;
    } catch {
      return false;
    }
  });
const date = z.iso.date().transform((v) => new Date(v));
export const repeat = task.extend({
  frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY', 'CUSTOM']).optional(),
  interval: z.number().int().min(1).max(365).optional(),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  scheduledTime: z.iso.time({ precision: -1 }).nullable().optional(),
  timezone: timezone.optional(),
  startDate: date.optional(),
  endDate: date.nullable().optional(),
});
function checkDates(start: Date, end?: Date | null) {
  if (end && end < start)
    throw new z.ZodError([{ code: 'custom', path: ['endDate'], message: 'End before start' }]);
}
export async function createRule(tx: Prisma.TransactionClient, data: z.infer<typeof repeat>) {
  const now = new Date();
  const zone = data.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const startDate = data.startDate ?? new Date(localDay(now, zone));
  checkDates(startDate, data.endDate);
  const frequency = data.frequency ?? 'DAILY';
  const continuous =
    frequency === 'DAILY' &&
    !data.startDate &&
    !data.endDate &&
    !data.scheduledTime &&
    (data.interval ?? 1) === 1;
  const rule = await tx.recurringTask.create({
    data: { ...data, ...scope, timezone: zone, frequency, startDate, continuous },
  });
  const slot = currentSlot(rule, undefined, now);
  if (slot) await tx.recurringTaskOccurrence.create({ data: slot });
  return rule;
}
const path = '/repetitive-tasks';
resource(path, repeat, z.strictObject({ isPaused: z.boolean() }), {
  pageInfo: async () => ({
    hasScheduled: !!(await db.recurringTask.findFirst({
      where: { ...scope, deletedAt: null, continuous: false },
      select: { id: true },
    })),
  }),
  list: (q) =>
    db.recurringTask.findMany({
      ...page(q),
      where: {
        ...search(q),
        deletedAt: null,
        isPaused: q.filter === 'paused' ? true : q.filter === 'active' ? false : undefined,
      },
    }),
  get: (id) => db.recurringTask.findUniqueOrThrow({ where: activeRule(id) }),
  create: (data) => db.$transaction((tx) => createRule(tx, data)),
  update: (id, data) =>
    db.$transaction(async (tx) => {
      const old = await lockRule(tx, id);
      if (old.continuous) {
        const { title, priority, description } = data;
        if (
          data.frequency ||
          data.interval ||
          data.startDate ||
          data.endDate ||
          data.scheduledTime ||
          data.weekdays?.length
        )
          throw new z.ZodError([
            { code: 'custom', path: ['frequency'], message: 'Continuous schedules are fixed' },
          ]);
        return tx.recurringTask.update({
          where: activeRule(id),
          data: { title, priority, description },
        });
      }
      checkDates(
        data.startDate ?? old.startDate,
        data.endDate === undefined ? old.endDate : data.endDate,
      );
      const updated = await tx.recurringTask.update({ where: activeRule(id), data });
      const slot = currentSlot(updated, old.occurrences[0], new Date());
      if (slot)
        await tx.recurringTaskOccurrence.updateMany({
          where: { recurringTaskId: id, occurrenceKey: slot.occurrenceKey, status: 'pending' },
          data: { scheduledFor: slot.scheduledFor },
        });
      return updated;
    }),
  remove: (id) =>
    db.$transaction(async (tx) => {
      await lockRule(tx, id);
      await tx.reminder.deleteMany({ where: { ...scope, recurringTaskId: id } });
      return tx.recurringTask.update({ where: activeRule(id), data: { deletedAt: new Date() } });
    }),
  toggle: (id, data) =>
    db.recurringTask.update({ where: { ...activeRule(id), continuous: false }, data }),
});
const history = path + '/:id/occurrences';
route('get', history, async (req, res) => {
  const q = query.parse(req.query);
  const parent = await db.recurringTask.findUniqueOrThrow({
    where: activeRule(id.parse(req.params.id)),
  });
  sendSuccess(
    req,
    res,
    await db.recurringTaskOccurrence.findMany({
      ...page(q),
      orderBy: { scheduledFor: 'desc' },
      where: { recurringTaskId: parent.id, status: q.status },
    }),
  );
});
route(
  'patch',
  history + '/:occurrenceId/status',
  async (req, res) => {
    const parent = id.parse(req.params.id);
    const occurrenceId = id.parse(req.params.occurrenceId);
    const next = status.parse(req.body).status;
    const saved = await db.$transaction(async (tx) => {
      const rule = await lockRule(tx, parent);
      const current = currentSlot(rule, rule.occurrences[0], new Date());
      const where = { id: occurrenceId, recurringTaskId: parent };
      const row = await tx.recurringTaskOccurrence.findUniqueOrThrow({ where });
      if (!current || current.occurrenceKey !== row.occurrenceKey)
        throw new AppError({
          statusCode: 409,
          code: ERROR_CODES.VALIDATION_ERROR,
          message: 'Refresh the current occurrence',
        });
      if (row.status === next) return row;
      return tx.recurringTaskOccurrence.update({ where, data: completion(next) });
    });
    sendSuccess(req, res, saved);
  },
  status,
);
