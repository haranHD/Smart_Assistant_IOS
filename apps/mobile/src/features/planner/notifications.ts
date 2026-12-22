import { expoGo, preview } from '@/config/preview';
import { Platform } from 'react-native';
import type { Item } from './model';
const prefix = preview ? 'sna-preview-' : 'planner-';
const sound = expoGo ? 'default' : 'reminder_ring.wav';
const ios =
  Platform.OS === 'ios'
    ? import('expo-notifications')
        .then((n) => {
          n.setNotificationHandler({
            handleNotification: async (notification) => {
              let systemSound = true;
              if (expoGo && enabled && notification.request.identifier.startsWith(prefix)) {
                try {
                  const permission = await n.getPermissionsAsync();
                  if (permission.granted && permission.ios?.allowsSound) {
                    const { ringOnce } = await import('./reminderRing');
                    ringOnce();
                    systemSound = false;
                  }
                } catch {
                  // Keep system sound if the foreground player is unavailable.
                }
              }
              return {
                shouldShowBanner: true,
                shouldShowList: true,
                shouldPlaySound: systemSound,
                shouldSetBadge: false,
              };
            },
          });
          return n;
        })
        .catch(() => null)
    : null;
let enabled = true;
export function setReminderPreference(value: boolean) {
  enabled = value;
  if (!enabled) return reconcile([]);
  return Promise.resolve('');
}
let queue = Promise.resolve('');
export function reconcile(rows: Item[], ask = false) {
  queue = queue
    .then(async () => {
      if (!ios) return 'unsupported';
      const n = await ios;
      if (!n) return 'scheduleFailed';
      const pending = await n.getAllScheduledNotificationsAsync();
      const active = (enabled ? rows : []).filter(
        (r) =>
          r.isEnabled &&
          r.task?.status !== 'completed' &&
          !r.recurringTask?.isPaused &&
          (r.isRecurring || Date.parse(r.remindAt!) > Date.now()),
      );
      const wanted = new Map(active.map((r) => [prefix + r.id, r]));
      for (const item of pending) {
        if (!item.identifier.startsWith(prefix)) continue;
        const row = wanted.get(item.identifier);
        if (
          row &&
          item.content.data?.version === row.updatedAt &&
          item.content.data?.ring === sound
        )
          wanted.delete(item.identifier);
        else await n.cancelScheduledNotificationAsync(item.identifier);
      }
      if (!enabled) return 'alertsOff';
      if (!active.length) return 'idle';
      let permission = await n.getPermissionsAsync();
      if (!permission.granted && ask && permission.canAskAgain)
        permission = await n.requestPermissionsAsync();
      if (!permission.granted) return 'denied';
      for (const [identifier, row] of wanted) {
        const date = new Date(row.remindAt!);
        const time = new Intl.DateTimeFormat('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
          timeZone: row.timezone,
        }).format(date);
        await n.scheduleNotificationAsync({
          identifier,
          content: {
            title: row.title,
            sound,
            body: row.description ?? '',
            data: { version: row.updatedAt, ring: sound },
          },
          trigger: row.isRecurring
            ? {
                type: n.SchedulableTriggerInputTypes.CALENDAR,
                timezone: row.timezone,
                repeats: true,
                hour: Number(time.slice(0, 2)),
                minute: Number(time.slice(3)),
                second: 0,
              }
            : { type: n.SchedulableTriggerInputTypes.DATE, date },
        });
      }
      return 'scheduled';
    })
    .catch(() => 'scheduleFailed');
  return queue;
}
