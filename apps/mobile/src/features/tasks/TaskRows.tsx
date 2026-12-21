import { AppText } from '@/components/ui/AppText';
import { glass } from '@/theme/glass';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import * as Haptics from 'expo-haptics';
import Swipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Calendar, Circle, CircleCheck, Ellipsis, Flag, Repeat, Trash2 } from 'lucide-react-native';
import { lightColors as colors } from '@/theme';
import type { Item } from '../planner/model';
import { TaskSymbol } from './TaskChrome';

type Actions = {
  busy: boolean;
  edit: (item: Item) => void;
  toggle: (item: Item) => Promise<boolean>;
  remove: (item: Item) => void;
  schedule: (item: Item) => void;
  flag: (item: Item) => void;
};

function TaskRow({ item, busy, edit, toggle, remove, schedule, flag }: Actions & { item: Item }) {
  const { t } = useTranslation();
  const done = item.status === 'completed';
  const flagged = item.priority === 'high';
  const recurring = item.source === 'occurrence';
  const [revealed, setRevealed] = useState(false);
  const swipe = useRef<SwipeableMethods>(null);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(done ? 0.45 : 1);
  const previous = useRef(done);
  useEffect(() => {
    if (previous.current === done) return;
    previous.current = done;
    scale.value = 0.72;
    scale.value = withSpring(1, { damping: 12, stiffness: 320 });
    opacity.value = withTiming(done ? 0.45 : 1, { duration: 220 });
  }, [done, opacity, scale]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const textStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const flagLabel = t(flagged ? 'screens.todo.unflag' : 'screens.todo.flag');
  const deleteLabel = t(recurring ? 'screens.todo.deleteSeries' : 'planner.delete');
  const scheduleLabel = t('screens.todo.schedule');
  function perform(action: Actions['edit']) {
    swipe.current?.close();
    if (!busy) action(item);
  }
  async function check() {
    if (Platform.OS === 'ios')
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const saved = await toggle(item);
    if (saved && !done && Platform.OS === 'ios')
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }
  return (
    <Swipeable
      ref={swipe}
      overshootLeft={false}
      overshootRight={false}
      leftThreshold={54}
      rightThreshold={40}
      onSwipeableClose={() => setRevealed(false)}
      onSwipeableOpen={(dir) => {
        setRevealed(dir === SwipeDirection.LEFT);
        if (dir === SwipeDirection.RIGHT) perform(flag);
      }}
      renderLeftActions={() => (
        <View style={[styles.action, styles.flag]} accessible={false}>
          <TaskSymbol
            name={flagged ? 'flag.slash' : 'flag.fill'}
            fallback={Flag}
            color={colors.white}
          />
        </View>
      )}
      renderRightActions={() => (
        <View
          style={styles.actions}
          aria-hidden={!revealed}
          importantForAccessibility={revealed ? 'auto' : 'no-hide-descendants'}
        >
          <Pressable
            style={[styles.action, styles.schedule]}
            accessibilityRole="button"
            accessibilityLabel={scheduleLabel}
            disabled={busy || !revealed}
            onPress={() => perform(schedule)}
          >
            <TaskSymbol name="calendar" fallback={Calendar} color={colors.white} />
            <AppText variant="caption" style={styles.actionLabel}>
              {scheduleLabel}
            </AppText>
          </Pressable>
          <Pressable
            style={[styles.action, styles.delete]}
            accessibilityRole="button"
            accessibilityLabel={deleteLabel}
            disabled={busy || !revealed}
            onPress={() => perform(remove)}
          >
            <TaskSymbol name="trash" fallback={Trash2} color={colors.white} />
            <AppText variant="caption" style={styles.actionLabel}>
              {deleteLabel}
            </AppText>
          </Pressable>
        </View>
      )}
    >
      <View style={styles.row}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done, disabled: busy }}
          aria-checked={done}
          accessibilityLabel={item.title + ' ' + t(done ? 'planner.completed' : 'planner.pending')}
          style={styles.check}
          disabled={busy}
          onPress={check}
        >
          <Animated.View style={iconStyle}>
            <TaskSymbol
              name={done ? 'checkmark.circle.fill' : 'circle'}
              fallback={done ? CircleCheck : Circle}
              size={24}
              color={done ? colors.primary : colors.controlOutline}
            />
          </Animated.View>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.body, pressed && styles.pressed]}
          onPress={() => edit(item)}
          accessibilityRole="button"
          accessibilityLabel={t('planner.edit') + ' ' + item.title}
          accessibilityActions={[
            { name: 'flag', label: flagLabel },
            { name: 'schedule', label: scheduleLabel },
            { name: 'delete', label: deleteLabel },
          ]}
          onAccessibilityAction={({ nativeEvent }) => {
            if (nativeEvent.actionName === 'flag') perform(flag);
            if (nativeEvent.actionName === 'schedule') perform(schedule);
            if (nativeEvent.actionName === 'delete') perform(remove);
          }}
        >
          <Animated.View style={[styles.copy, textStyle]}>
            <AppText variant="body" style={[styles.title, done && styles.completed]}>
              {item.title}
            </AppText>
            {!!item.description && (
              <AppText variant="metadata" style={styles.meta}>
                {item.description}
              </AppText>
            )}
            <View style={styles.metaRow}>
              {flagged && (
                <TaskSymbol name="flag.fill" fallback={Flag} size={14} color={colors.errorText} />
              )}
              <AppText variant="metadata" style={[styles.meta, flagged && styles.high]}>
                {t('planner.' + (item.priority ?? 'normal'))}
              </AppText>
              {recurring && (
                <TaskSymbol
                  name="repeat"
                  fallback={Repeat}
                  size={15}
                  color={colors.textSecondary}
                />
              )}
              {done && (
                <AppText variant="metadata" style={styles.meta}>
                  {t('planner.completed')}
                </AppText>
              )}
            </View>
          </Animated.View>
          <TaskSymbol name="ellipsis" fallback={Ellipsis} size={18} color={colors.textSecondary} />
        </Pressable>
      </View>
    </Swipeable>
  );
}

export function TaskRows({ rows, ...actions }: Actions & { rows: Item[] }) {
  const { t } = useTranslation();
  const [holding, setHolding] = useState<string[]>([]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const active = timers.current;
    return () => active.forEach(clearTimeout);
  }, []);
  async function toggle(item: Item) {
    if (item.status === 'completed') return actions.toggle(item);
    setHolding((ids) => [...ids, item.id]);
    const saved = await actions.toggle(item);
    function release() {
      setHolding((ids) => ids.filter((id) => id !== item.id));
    }
    if (!saved) release();
    else {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        release();
      }, 400);
      timers.current.add(timer);
    }
    return saved;
  }
  const completed = rows.filter((r) => r.status === 'completed' && !holding.includes(r.id));
  const pending = rows.filter((r) => r.status !== 'completed' || holding.includes(r.id));
  function group(items: Item[]) {
    if (!items.length) return null;
    return (
      <GlassSurface>
        <View style={styles.group}>
          {items.map((item, index) => (
            <View key={item.source + '-' + item.id}>
              {index > 0 && <View style={styles.divider} />}
              <TaskRow {...actions} item={item} toggle={toggle} />
            </View>
          ))}
        </View>
      </GlassSurface>
    );
  }
  return (
    <>
      {group(pending)}
      {!!completed.length && (
        <AppText variant="taskTitle" accessibilityRole="header" style={styles.heading}>
          {t('planner.completed')} ({completed.length})
        </AppText>
      )}
      {group(completed)}
    </>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: 15,
    overflow: 'hidden',
  },
  divider: { marginLeft: 44, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  heading: {
    fontSize: 17,
    lineHeight: 25,
    color: colors.textPrimary,
    marginTop: 6,
  },
  row: { flexDirection: 'row', backgroundColor: glass.row },
  body: {
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 8,
    paddingRight: 14,
    alignItems: 'center',
  },
  copy: { flex: 1, gap: 3 },
  title: { fontSize: 16, lineHeight: 24, color: colors.textPrimary },
  completed: { textDecorationLine: 'line-through' },
  check: { alignItems: 'center', justifyContent: 'center', width: 44, height: 44, marginTop: 2 },
  meta: { fontSize: 13, lineHeight: 20, color: colors.textSecondary, flexShrink: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  high: { color: colors.errorText },
  pressed: { opacity: 0.65 },
  actions: { flexDirection: 'row' },
  action: { width: 86, alignItems: 'center', justifyContent: 'center', padding: 5, gap: 4 },
  actionLabel: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.white,
    textAlign: 'center',
  },
  flag: { backgroundColor: colors.primary },
  schedule: { backgroundColor: colors.primary },
  delete: { backgroundColor: colors.danger },
});
