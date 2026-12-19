import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  Check,
  Ellipsis,
  SlidersHorizontal,
  Plus,
  Repeat,
  Search,
  Settings,
  Flag,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppCard, AppText, AppTextInput } from '@/components/ui';
import { useAppTheme } from '@/theme';
import { slateLight } from '@/theme/colors';
import type { Item } from '../planner/model';

export function TodoHeader({
  total,
  completed,
  settings,
}: {
  total?: number;
  completed?: number;
  settings: () => void;
}) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const safeTotal = total ?? 0;
  const progress = safeTotal > 0 ? Math.round((completed ?? 0) / safeTotal * 100) : 0;
  const colors = slateLight;
  const title = t('screens.todo.title');
  return (
    <View style={styles.header}>
      <View style={styles.row}>
        <AppText
          variant={title.length > 10 ? 'secondaryTitle' : 'progress'}
          accessibilityRole="header"
          style={[styles.fill, title.length > 10
            ? { fontSize: width < 380 ? 20 : 23 }
            : { fontSize: 34, lineHeight: 42 }]}
        >
          {title}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('screens.settings.title')}
          onPress={settings}
          style={({ pressed }) => [
            styles.target, styles.settings,
            { backgroundColor: colors.surface, borderColor: colors.border },
            pressed && styles.pressed,
          ]}
        >
          <Settings size={21} color={colors.accent} />
        </Pressable>
      </View>
      <View style={[styles.progressCard, { backgroundColor: colors.primary }]}>
        <AppText variant="cardHeading" style={{ color: colors.white }}>{t('screens.todo.progressTitle')}</AppText>
        <View style={styles.row}>
          <AppText variant="description" style={[styles.fill, { color: colors.surfaceSecondary }]}>
            {t('screens.todo.progress', { completed: completed ?? 0, total: safeTotal })}
          </AppText>
          <AppText variant="cardHeading" style={{ color: colors.white }}>{progress}%</AppText>
        </View>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={t('screens.todo.progressTitle')}
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          style={[styles.track, { backgroundColor: colors.track }]}
        >
          <View style={{ width: `${progress}%`, height: '100%', backgroundColor: colors.white }} />
        </View>
      </View>
    </View>
  );
}

export function TodoControls({
  search,
  onSearch,
  filter,
  onFilter,
  add,
}: {
  search: string;
  onSearch: (value: string) => void;
  filter: string;
  onFilter: (value: string) => void;
  add: () => void;
}) {
  const { t } = useTranslation();
  const colors = slateLight;
  const [expanded, setExpanded] = useState(filter !== 'all');
  const { width, fontScale } = useWindowDimensions();
  return (
    <View style={styles.tools}>
      <View style={[styles.controls, width / fontScale < 310 && styles.stacked]}>
        <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Search size={20} color={colors.textSecondary} />
          <View style={styles.fill}>
            <AppTextInput
              accessibilityLabel={t('planner.search')}
              placeholder={t('planner.search')}
              value={search}
              onChangeText={onSearch}
              style={styles.searchField}
              clearButtonMode="while-editing"
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('screens.todo.filter') + ', ' + t('planner.' + filter)}
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(value => !value)}
            style={[styles.target, (expanded || filter !== 'all') && {
              backgroundColor: colors.surfaceSecondary, borderRadius: 10,
            }]}
          >
            <SlidersHorizontal size={17} color={colors.accent} />
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={add}
          style={({ pressed }) => [
            styles.add, { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
          ]}
        >
          <Plus size={20} color={colors.white} />
          <AppText variant="button" style={{ color: colors.white, flexShrink: 1 }}>
            {t('planner.add')}
          </AppText>
        </Pressable>
      </View>
      {expanded && (
        <PlannerFilters
          options={['all', 'pending', 'completed']}
          filter={filter}
          onFilter={onFilter}
        />
      )}
    </View>
  );
}

export function PlannerFilters({
  options,
  filter,
  onFilter,
}: {
  options: string[];
  filter: string;
  onFilter: (value: string) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useAppTheme();
  return (
    <View style={[styles.filters, { backgroundColor: colors.surfaceSecondary }]}>
      {options.map((value) => {
        const selected = filter === value;
        return (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityLabel={t('planner.' + value)}
            accessibilityState={{ selected }}
            aria-pressed={selected}
            onPress={() => onFilter(value)}
            style={({ pressed }) => [
              styles.segment,
              selected && { backgroundColor: colors.surface },
              pressed && styles.pressed,
            ]}
          >
            <AppText
              variant="metadata"
              style={{ color: selected ? colors.accent : colors.textSecondary, textAlign: 'center' }}
            >
              {t('planner.' + value)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
export function TodoItem({
  item,
  done,
  busy,
  edit,
  toggle,
}: {
  item: Item;
  done: boolean;
  busy: boolean;
  edit: () => void;
  toggle: () => void;
}) {
  const { t } = useTranslation();
  const priority = item.priority === 'high' || item.priority === 'low' ? item.priority : 'normal';
  const colors = slateLight;
  const tone = priority === 'high'
    ? { active: colors.errorText, background: colors.errorBackground }
    : priority === 'low'
      ? { active: colors.successText, background: colors.successBackground }
      : { active: colors.accent, background: colors.surfaceSecondary };
  const status = t(done ? 'planner.completed' : 'planner.pending');
  return (
    <AppCard padded={false} style={styles.card}>
      <Pressable
        accessibilityRole="checkbox"
        aria-checked={done}
        accessibilityState={{ checked: done, disabled: busy }}
        accessibilityLabel={item.title + ' ' + status}
        disabled={busy}
        onPress={toggle}
        style={({ pressed }) => [styles.target, pressed && styles.pressed]}
      >
        <View style={[styles.circle, { borderColor: colors.controlOutline },
          done && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
          {done ? <Check size={15} color={colors.white} strokeWidth={2.5} /> : null}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('planner.edit') + ' ' + item.title}
        onPress={edit}
        style={({ pressed }) => [styles.editor, pressed && styles.pressed]}
      >
        <View>
          <View style={styles.row}>
            <AppText variant="cardHeading" style={[styles.fill, done && styles.finished]}>
              {item.title}
            </AppText>
            <Ellipsis size={22} color={colors.textSecondary} />
          </View>
          {item.description ? (
            <AppText
              variant="description"
              tone="secondary"
              numberOfLines={2}
              style={styles.description}
            >
              {item.description}
            </AppText>
          ) : null}
          <View style={styles.tags}>
            <View style={[styles.tag, { backgroundColor: tone.background }]}>
              <Flag size={12} color={tone.active} />
              <AppText variant="metadata" style={{ color: tone.active, flexShrink: 1 }}>
                {t('planner.' + priority)}
              </AppText>
            </View>
            <AppText variant="metadata" style={{ flexShrink: 1, color: done ? colors.successText : colors.textSecondary }}>
              {status}
            </AppText>
            {item.source === 'occurrence' ? (
              <Repeat size={15} color={colors.textSecondary} accessibilityLabel={t('planner.repeats')} />
            ) : null}
          </View>
        </View>
      </Pressable>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  header: { gap: 18, paddingTop: 4, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  target: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  settings: { borderRadius: 22, borderWidth: 1 },
  pressed: { opacity: 0.7 },
  progressCard: { padding: 14, gap: 4, borderRadius: 13 },
  track: { marginTop: 6, height: 10, borderRadius: 5, overflow: 'hidden' },
  tools: { gap: 10, marginBottom: 6 },
  controls: { flexDirection: 'row', gap: 10 },
  stacked: { flexDirection: 'column' },
  search: {
    flexDirection: 'row', flexGrow: 1, flexShrink: 1, alignItems: 'center',
    paddingLeft: 12, borderWidth: 1, borderRadius: 12, minHeight: 46,
  },
  searchField: { borderWidth: 0, paddingHorizontal: 8, minHeight: 44 },
  add: {
    minHeight: 46, paddingHorizontal: 14, borderRadius: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 12, padding: 4 },
  segment: {
    flexGrow: 1, minHeight: 44, paddingHorizontal: 8, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  card: { flexDirection: 'row', borderWidth: 1, borderRadius: 12, paddingLeft: 4, paddingTop: 5 },
  circle: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  editor: { flex: 1, paddingTop: 10, paddingBottom: 16, paddingRight: 14, paddingLeft: 3 },
  description: { marginTop: 4 },
  finished: { textDecorationLine: 'line-through', opacity: 0.7 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginTop: 11 },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 5, maxWidth: '100%',
    paddingHorizontal: 9, paddingVertical: 3, borderRadius: 9,
  },
});
