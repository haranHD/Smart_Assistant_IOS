import { Prisma, type VoiceReceipt } from '@prisma/client';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { sendSuccess } from '../../common/responses/api-response';
import { active, digest } from '../auth/session';
import { router } from '../planner/controller';
import { db, scope, key, literalSearch } from '../planner/repository';
import { task, query, id } from '../planner/schema';
import { note } from '../planner/notes.service';
import { completion } from '../planner/tasks.service';
import { timezone, createRule, repeat } from '../planner/repeat.service';
import { reminder, persistReminder } from '../planner/reminders.service';
import { todoPage } from '../planner/todo.service';
import { currentSlot, lockRule } from '../planner/lifecycle';
import { parseCommand, type Command } from './commands';

type Tx = Prisma.TransactionClient;
const request = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('run'),
    requestId: id,
    text: z.string().trim().min(1).max(1000),
    timezone,
  }),
  z.strictObject({ action: z.enum(['confirm', 'undo']), requestId: id }),
]);
type Input = z.infer<typeof request>;
type Answer = { state: string; intent: string; reason?: string; items?: string[]; more?: boolean };
const ask = (reason: string, intent = 'UNKNOWN_INTENT'): Answer => ({
  state: 'clarify',
  reason,
  intent,
});
const same = (title: string) => ({
  ...scope,
  title: { equals: title, mode: 'insensitive' as const },
});
const pageSize = 10;
async function lookup(tx: Tx, c: Command) {
  const { intent, title } = c;
  const contains = { contains: literalSearch(title), mode: 'insensitive' as const };
  const orderBy = { updatedAt: 'desc' as const };
  if (intent === 'LIST_REMINDERS') {
    const rows = await tx.reminder.findMany({
      where: { ...scope, isEnabled: true },
      orderBy: { remindAt: 'asc' },
      take: pageSize + 1,
    });
    return rows.map(
      (r) =>
        r.title +
        ' ' +
        r.remindAt.toLocaleString('en-IN', {
          timeZone: r.timezone,
          ...(r.isRecurring ? {} : { dateStyle: 'short' }),
          timeStyle: 'short',
        }),
    );
  }
  if (intent === 'SEARCH_NOTES') {
    const rows = await tx.note.findMany({
      where: { ...scope, OR: [{ title: contains }, { content: contains }] },
      orderBy,
      take: pageSize + 1,
    });
    return rows.map((r) => r.title);
  }
  if (intent === 'READ_NOTE') {
    const rows = await tx.note.findMany({ where: same(title), take: 2 });
    return rows.length > 1 ? undefined : rows.map((r) => r.content || r.title);
  }
  const status =
    intent === 'LIST_COMPLETED_TASKS'
      ? 'completed'
      : intent === 'LIST_PENDING_TASKS'
        ? 'pending'
        : undefined;
  const rows = await todoPage(
    tx,
    query.parse({ status, search: title || undefined, view: 'page', limit: pageSize + 1 }),
    false,
  );
  if (Array.isArray(rows)) throw Error('Expected page');
  return rows.items.map((r) => r.title);
}

async function remove(tx: Tx, r: VoiceReceipt, undo: boolean): Promise<Answer> {
  const { intent, recordId, version } = r;
  if (!recordId || !version || Date.now() - r.createdAt.getTime() > 120000) return ask('expired');
  const where = { ...key(recordId), updatedAt: version };
  let count = 0;
  if (intent === 'CREATE_NOTE' || intent === 'DELETE_NOTE')
    count = (await tx.note.deleteMany({ where })).count;
  else if (intent === 'CREATE_REMINDER' || intent === 'DELETE_REMINDER')
    count = (await tx.reminder.deleteMany({ where })).count;
  else if (intent === 'CREATE_TASK' || intent === 'DELETE_TASK')
    count = (await tx.task.deleteMany({ where: { ...where, reminders: { none: {} } } })).count;
  else if (intent === 'CREATE_REPETITIVE_TASK' && undo) {
    await lockRule(tx, recordId);
    count = (
      await tx.recurringTask.updateMany({
        where: {
          ...where,
          deletedAt: null,
          reminders: { none: {} },
          occurrences: { none: { status: 'completed' } },
        },
        data: { deletedAt: new Date() },
      })
    ).count;
  }
  if (!count) return ask('changed', intent);
  const state = undo ? 'undone' : 'deleted';
  await tx.voiceReceipt.update({
    where: { ownerId_requestId: { ...scope, requestId: r.requestId } },
    data: { state },
  });
  return { intent, state };
}

async function execute(tx: Tx, input: Input, sessionId: string): Promise<Answer> {
  const { requestId } = input;
  const where = { ownerId_requestId: { ...scope, requestId } };
  const receipt = await tx.voiceReceipt.findUnique({ where });
  if (receipt && receipt.sessionId !== sessionId) return ask('expired');
  if (input.action !== 'run') {
    if (!receipt) return ask('expired');
    const undo = input.action === 'undo';
    if (receipt.state === (undo ? 'undone' : 'deleted'))
      return { intent: receipt.intent, state: receipt.state };
    if (receipt.state !== (undo ? 'saved' : 'confirm')) return ask('expired');
    return remove(tx, receipt, undo);
  }
  const fingerprint = digest(JSON.stringify([input.text, input.timezone]));
  if (receipt) {
    if (receipt.fingerprint !== fingerprint) return ask('expired');
    return { state: receipt.state, intent: receipt.intent };
  }
  const c = parseCommand(input.text, input.timezone);
  const { intent, title, description, priority } = c;
  if (c.reason || intent === 'UNKNOWN_INTENT') return ask(c.reason ?? 'unclear');
  if (title.length > 255) return ask('title', intent);
  if (/^(LIST_|SEARCH_|READ_)/.test(intent)) {
    const items = await lookup(tx, c);
    return !items
      ? ask('multiple', intent)
      : {
          intent,
          state: 'results',
          items: items.slice(0, pageSize),
          more: items.length > pageSize,
        };
  }
  const fields = { title, description, priority };
  const zone = input.timezone;
  let state = 'saved';
  let row: { id: string; updatedAt: Date; title?: string };
  switch (intent) {
    case 'CREATE_TASK':
      row = await tx.task.create({ data: { ...scope, ...task.parse(fields) } });
      break;
    case 'CREATE_NOTE':
      row = await tx.note.create({
        data: { ...scope, ...note.parse({ title, content: description }) },
      });
      break;
    case 'CREATE_REPETITIVE_TASK':
      row = await createRule(
        tx,
        repeat.parse({ ...fields, timezone: zone, frequency: 'DAILY', scheduledTime: c.time }),
      );
      break;
    case 'CREATE_REMINDER':
      row = await persistReminder(
        tx,
        reminder.parse({ title, timezone: zone, remindAt: c.remindAt, isRecurring: c.daily }),
      );
      break;
    case 'DELETE_NOTE':
    case 'DELETE_REMINDER':
    case 'UPDATE_REMINDER': {
      const matches =
        intent === 'DELETE_NOTE'
          ? await tx.note.findMany({ where: same(title), take: 2 })
          : await tx.reminder.findMany({ where: same(title), take: 2 });
      if (matches.length !== 1) return ask(matches.length ? 'multiple' : 'missing', intent);
      row = matches[0]!;
      if (intent === 'UPDATE_REMINDER') {
        if ('isRecurring' in row && row.isRecurring) return ask('change', intent);
        row = await persistReminder(
          tx,
          reminder
            .pick({ remindAt: true, timezone: true })
            .parse({ remindAt: c.remindAt, timezone: zone }),
          row.id,
        );
        state = 'updated';
      } else state = 'confirm';
      break;
    }
    case 'REOPEN_TASK':
    case 'COMPLETE_TASK':
    case 'UPDATE_TASK':
    case 'DELETE_TASK': {
      const rows = await todoPage(
        tx,
        query.parse({ search: title, view: 'page', limit: 100 }),
        false,
      );
      if (Array.isArray(rows) || rows.hasMore) return ask('multiple', intent);
      const matches = rows.items.filter((r) => r.title.toLowerCase() === title.toLowerCase());
      if (matches.length !== 1) return ask(matches.length ? 'multiple' : 'missing', intent);
      const target = matches[0]!;
      if (target.source === 'occurrence' && (intent === 'UPDATE_TASK' || intent === 'DELETE_TASK'))
        return ask('change', intent);
      if (intent === 'DELETE_TASK' && target.source === 'task') {
        row = target;
        state = 'confirm';
      } else if (intent === 'UPDATE_TASK') {
        row = await tx.task.update({
          where: key(target.id),
          data: task.parse({ title: c.change }),
        });
        state = 'updated';
      } else {
        const status = intent === 'COMPLETE_TASK' ? 'completed' : 'pending';
        if (target.status === status) return ask('unchanged', intent);
        if (target.source === 'occurrence') {
          const rule = await lockRule(tx, target.sourceId);
          if (
            currentSlot(rule, rule.occurrences[0], new Date())?.occurrenceKey !==
            target.occurrenceKey
          )
            return ask('changed', intent);
          row = await tx.recurringTaskOccurrence.update({
            where: { id: target.id, recurringTaskId: rule.id },
            data: completion(status),
          });
        } else row = await tx.task.update({ where: key(target.id), data: completion(status) });
        state = 'updated';
      }
      break;
    }
    default:
      return ask('unclear');
  }
  await tx.voiceReceipt.create({
    data: {
      ...scope,
      sessionId,
      requestId,
      fingerprint,
      intent,
      state,
      recordId: row.id,
      version: row.updatedAt,
    },
  });
  return { intent, state, items: state === 'confirm' ? [title] : undefined };
}

export async function dispatch(input: Input, sessionId: string, stale: () => boolean) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(
        async (tx) => {
          if (stale()) throw Error('Cancelled');
          const answer = await execute(tx, input, sessionId);
          const session = await tx.deviceSession.findFirst({
            where: { id: sessionId, userId: scope.ownerId, ...active() },
            select: { id: true },
          });
          if (!session || stale()) throw Error('Expired');
          return answer;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (e) {
      if (
        stale() ||
        attempt >= 2 ||
        !(e instanceof Prisma.PrismaClientKnownRequestError) ||
        !['P2034', 'P2002'].includes(e.code)
      )
        throw e;
    }
  }
}
router.post(
  '/voice/command',
  rateLimit({ windowMs: 60000, limit: 30, keyGenerator: () => scope.ownerId }),
  async (req, res) => {
    const input = request.parse(req.body);
    const answer = await dispatch(input, res.locals.session.id, () => res.destroyed || req.aborted);
    if (!res.destroyed) sendSuccess(req, res, answer);
  },
);
