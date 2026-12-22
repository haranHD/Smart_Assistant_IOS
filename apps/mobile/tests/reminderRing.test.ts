import { it, vi, expect } from 'vitest';
import { reconcile } from '../src/features/planner/notifications';
const stubs = vi.hoisted(() => ({
  ring: vi.fn(),
  schedule: vi.fn(),
  permissions: vi.fn(),
  handler: undefined as
    undefined | ((n: { request: { identifier: string } }) => Promise<{ shouldPlaySound: boolean }>),
}));
vi.mock('@/config/preview', () => ({ preview: true, expoGo: true }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('../src/features/planner/reminderRing', () => ({ ringOnce: stubs.ring }));
vi.mock('expo-notifications', () => ({
  setNotificationHandler: (o: { handleNotification: typeof stubs.handler }) => {
    stubs.handler = o.handleNotification;
  },
  getAllScheduledNotificationsAsync: async () => [],
  getPermissionsAsync: stubs.permissions,
  scheduleNotificationAsync: stubs.schedule,
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
it('keeps the system sound in the background and plays one ring for an allowed foreground reminder', async () => {
  stubs.permissions.mockResolvedValue({ granted: true, ios: { allowsSound: true } });
  expect(
    await reconcile([
      {
        id: '1',
        title: 'Call',
        isEnabled: true,
        remindAt: new Date(Date.now() + 60000).toISOString(),
      },
    ]),
  ).toBe('scheduled');
  expect(stubs.schedule.mock.calls[0]![0].content.sound).toBe('default');
  const request = { identifier: 'sna-preview-1' };
  expect((await stubs.handler!({ request })).shouldPlaySound).toBe(false);
  expect((await stubs.handler!({ request: { identifier: 'other' } })).shouldPlaySound).toBe(true);
  stubs.permissions.mockResolvedValue({ granted: true, ios: { allowsSound: false } });
  await stubs.handler!({ request });
  expect(stubs.ring).toHaveBeenCalledTimes(1);
});
