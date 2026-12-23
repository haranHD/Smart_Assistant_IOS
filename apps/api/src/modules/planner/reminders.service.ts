import { lockRule } from './lifecycle';
import { z } from 'zod';
import { db, key, scope, page, search } from './repository';
import { resource } from './controller';
import { fields, id } from './schema';
import { timezone } from './repeat.service';
import type { Prisma } from '@prisma/client';
export const reminder = z.strictObject({
  ...fields,
  timezone,
  remindAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  taskId: id.nullable().optional(),
  recurringTaskId: id.nullable().optional(),
  isRecurring: z.boolean().optional(),
});
const include = {
  task: { select: { status: true } },
  recurringTask: { select: { isPaused: true } },
};
function persist(input: Partial<z.infer<typeof reminder>>, recordId?: string) {
  return db.$transaction((tx) => persistReminder(tx, input, recordId));
}
export async function persistReminder(
  tx: Prisma.TransactionClient,
  input: Partial<z.infer<typeof reminder>>,
  recordId?: string,
) {
  const old = recordId ? await tx.reminder.findUniqueOrThrow({ where: key(recordId) }) : undefined;
  const data = reminder
    .omit({ remindAt: true })
    .extend({ remindAt: z.date() })
    .parse(
      Object.fromEntries(
        Object.entries({ ...old, ...input }).filter(([field]) => field in reminder.shape),
      ),
    );
  if (
    !data.isRecurring &&
    (input.remindAt || old?.isRecurring) &&
    data.remindAt.getTime() <= Date.now()
  )
    throw new z.ZodError([
      { path: ['remindAt'], code: 'custom', message: 'One-time alerts require a future time' },
    ]);
  if (data.taskId && data.recurringTaskId)
    throw new z.ZodError([{ path: ['taskId'], code: 'custom', message: 'Select one target' }]);
  if (data.taskId) await tx.task.findUniqueOrThrow({ where: key(data.taskId) });
  if (data.recurringTaskId) await lockRule(tx, data.recurringTaskId);
  const targetType = data.taskId
    ? ('TASK' as const)
    : data.recurringTaskId
      ? ('RECURRING_TASK' as const)
      : ('STANDALONE' as const);
  const values = { ...data, targetType, cronOrRule: data.isRecurring ? 'DAILY' : null };
  return recordId
    ? tx.reminder.update({ where: key(recordId), data: values })
    : tx.reminder.create({ data: { ...values, ...scope } });
}
resource('/reminders', reminder, z.strictObject({ isEnabled: z.boolean() }), {
  list: (q) =>
    db.reminder.findMany({
      ...page(q),
      where: {
        ...search(q),
        isEnabled: q.filter === 'enabled' ? true : q.filter === 'disabled' ? false : undefined,
      },
      include,
    }),
  get: (id) => db.reminder.findUniqueOrThrow({ where: key(id), include }),
  create: (data) => persist(data),
  update: (id, data) => persist(data, id),
  remove: (id) => db.reminder.delete({ where: key(id) }),
  toggle: (id, data) => db.reminder.update({ where: key(id), data }),
});
