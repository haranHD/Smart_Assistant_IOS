import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { list, pageQuery } from '../src/features/planner/hooks';
import { apiClient } from '../src/services/api/client';
vi.mock('../src/services/api/client', () => ({ apiClient: { get: vi.fn() } }));
import { it, expect, vi } from 'vitest';
import {
  initial,
  payload,
  state,
  failureMessage,
  linkOptions,
} from '../src/features/planner/model';
import { reconcile, setReminderPreference } from '../src/features/planner/notifications';
import { resources } from '../src/localization';
const mocks = vi.hoisted(() => ({
  foreground: undefined as undefined | (() => Promise<unknown>),
  schedule: vi.fn(),
  cancel: vi.fn(),
  get: vi.fn(),
  permissions: vi.fn(),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler: (handler: { handleNotification: () => Promise<unknown> }) => {
    mocks.foreground = handler.handleNotification;
  },
  getAllScheduledNotificationsAsync: mocks.get,
  getPermissionsAsync: mocks.permissions,
  scheduleNotificationAsync: mocks.schedule,
  cancelScheduledNotificationAsync: mocks.cancel,
  SchedulableTriggerInputTypes: { DATE: 'date', CALENDAR: 'calendar' },
}));
it('validates forms, hides task dates and routes completion', () => {
  const draft = { ...initial(), title: 'Test' };
  expect(payload('todo', draft)).toEqual({ title: 'Test', description: '', priority: 'normal' });
  expect(payload('repetitive', draft)).toEqual({
    ...payload('todo', draft),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });
  expect(payload('repetitive', draft, true)).toEqual(payload('todo', draft));
  expect(() => payload('details', { ...draft, title: ' ' })).toThrow();
  expect(payload('reminder', draft)).toHaveProperty('remindAt');
  expect(
    state('todo', { id: 'b', title: 'test', source: 'occurrence', recurringTaskId: 'a' }).path,
  ).toBe('repetitive-tasks/a/occurrences/b/status');
  expect(Object.keys(resources.ta.translation.planner)).toEqual(
    Object.keys(resources.en.translation.planner),
  );
});
it('handles denied access, schedule, duplicate prevention and cancellation', async () => {
  const row = {
    id: '1',
    title: 'Test',
    updatedAt: 'v1',
    isEnabled: true,
    remindAt: new Date(Date.now() + 600000).toISOString(),
  };
  mocks.get.mockResolvedValue([]);
  mocks.permissions
    .mockResolvedValueOnce({ granted: false, canAskAgain: false })
    .mockResolvedValue({ granted: true });
  expect(await reconcile([row], true)).toBe('denied');
  expect(mocks.schedule).not.toHaveBeenCalled();
  expect(await reconcile([row])).toBe('scheduled');
  expect(await mocks.foreground!()).toMatchObject({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
  });
  expect(mocks.schedule.mock.calls[0]![0].content.sound).toBe('reminder_ring.wav');
  mocks.get.mockResolvedValue([
    { identifier: 'planner-1', content: { data: { version: 'v1', ring: 'reminder_ring.wav' } } },
  ]);
  await reconcile([row]);
  expect(mocks.schedule).toHaveBeenCalledTimes(1);
  await reconcile([{ ...row, updatedAt: 'v2', isRecurring: true }]);
  expect(mocks.schedule).toHaveBeenCalledTimes(2);
  await reconcile([]);
  expect(mocks.cancel).toHaveBeenCalledTimes(2);
});

it('disabling alerts cancels planner requests only, then restores enabled reminders', async () => {
  mocks.schedule.mockClear();
  mocks.cancel.mockClear();
  mocks.get.mockResolvedValue([
    { identifier: 'planner-2', content: {} },
    { identifier: 'another-app-feature', content: {} },
  ]);
  const row = {
    id: '2',
    title: 'alert',
    isEnabled: true,
    isRecurring: true,
    remindAt: new Date().toISOString(),
    timezone: 'UTC',
  };
  expect(await setReminderPreference(false)).toBe('alertsOff');
  expect(mocks.cancel).toHaveBeenCalledTimes(1);
  expect(mocks.cancel).toHaveBeenCalledWith('planner-2');
  mocks.get.mockResolvedValue([]);
  await reconcile([row]);
  expect(mocks.schedule).not.toHaveBeenCalled();
  await setReminderPreference(true);
  await reconcile([row]);
  expect(mocks.schedule).toHaveBeenCalledTimes(1);
});

it('limits descriptions and binds the selected duplicate by id', () => {
  const rows = linkOptions(['a', 'b'].map((id) => ({ id, title: 'Same' })));
  expect(rows[0]!.label).not.toEqual(rows[1]!.label);
  const draft = {
    ...initial(),
    title: 'Test',
    link: 'tasks/' + rows[1]!.id,
    description: 'x'.repeat(10000),
  };
  expect(payload('reminder', draft)).toMatchObject({ taskId: 'b', recurringTaskId: null });
  expect(() => payload('reminder', { ...draft, description: draft.description + 'x' })).toThrow();
});
it('preserves daily wall time across a DST gap and rejects expired one-time values', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(new Date('2026-03-08T12:00Z'));
    const d = { ...initial(), title: 'Test', timezone: 'America/New_York', repeat: 'DAILY' };
    for (const when of ['00:00', '02:30', '08:30', '23:59']) {
      const result = payload('reminder', { ...d, when });
      if (!('remindAt' in result)) throw Error();
      expect(initial({ ...result, id: '1' }).when).toBe(when);
    }
    for (const when of ['24:00', '08:61', ''])
      expect(() => payload('reminder', { ...d, when })).toThrow();
    expect(() => payload('reminder', { ...d, repeat: 'once', when: '2020-01-01 08:30' })).toThrow();
  } finally {
    vi.useRealTimers();
  }
});
it('chooses specific recovery guidance for failed requests', () => {
  expect([400, 404, 409, 429, 500, 503, undefined].map(failureMessage)).toEqual([
    'badInput',
    'missingItem',
    'conflict',
    'slowDown',
    'serverFailure',
    'serverFailure',
    'failed',
  ]);
});

it('keeps duplicate links distinct across pages', () => {
  const row = { title: 'Duplicate', id: 'one' };
  expect(linkOptions([row], 0, true)[0]?.label).toBe('Duplicate · #1');
  expect(linkOptions([{ ...row, id: 'two' }], 20, false)[0]?.label).toBe('Duplicate · #21');
});

it('reuses the refreshed mounted reminder page and includes off-screen reminders once', async () => {
  const client = new QueryClient();
  const offsets: number[] = [];
  vi.mocked(apiClient.get).mockImplementation(async (_, config) => {
    const offset = Number(config?.params.offset);
    offsets.push(offset);
    return {
      data: {
        data: {
          items: Array.from({ length: offset ? 1 : 20 }, (_, i) => ({
            id: String(offset + i),
            title: 'Duplicate',
          })),
          hasMore: offset === 0,
        },
      },
    } as Awaited<ReturnType<typeof apiClient.get>>;
  });
  const request = pageQuery('reminders', 0, { filter: 'all', search: '' });
  const observer = new QueryObserver(client, request);
  const unsub = observer.subscribe(() => {});
  try {
    await client.fetchQuery(request);
    for (let i = 0; i < 3; i++) {
      offsets.length = 0;
      await client.invalidateQueries({ queryKey: ['planner', 'reminders'] });
      const rows = await list('reminders', client);
      expect(new Set(rows.map((r) => r.id)).size).toBe(21);
      expect(offsets).toEqual([0, 20]);
    }
  } finally {
    unsub();
    client.clear();
  }
});

it('copies completed tasks and recurring occurrences as independent pending To-Dos', () => {
  const fields = { title: 'Review', description: 'Line one\nLine two', priority: 'high' };
  for (const source of ['task', 'occurrence']) {
    const row = {
      ...fields,
      source,
      id: 'existing',
      status: 'completed',
      recurringTaskId: 'series',
      occurrenceKey: 'today',
      isRecurring: true,
    };
    expect(payload('todo', initial(row))).toEqual(fields);
    expect(row.status).toBe('completed');
  }
});
