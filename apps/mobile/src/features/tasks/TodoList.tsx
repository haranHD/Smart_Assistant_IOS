import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { SlidersHorizontal, Plus, Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText, AppTextInput } from '@/components/ui';
import { lightColors as colors, useAppTheme } from '@/theme';
import { TaskSymbol } from './TaskChrome';

export function TodoHeader({
  total = 0,
  completed = 0,
  offset,
}: {
  total?: number;
  completed?: number;
  offset: SharedValue<number>;
}) {
  const { t } = useTranslation();
  const title = t('screens.todo.title');
  const { width } = useWindowDimensions();
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
  const large = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, 38], [1, 0], 'clamp'),
    transform: [{ translateY: interpolate(offset.value, [0, 46], [0, 8], 'clamp') }],
  }));
  return (
    <View style={styles.header}>
      <Animated.View style={large}>
        <Text
          accessibilityRole="header"
          style={[
            styles.large,
            title.length > 10 && { fontSize: Math.min(34, width / 12), lineHeight: 40 },
          ]}
        >
          {title}
        </Text>
      </Animated.View>
      <View style={styles.progressCard}>
        <View style={styles.row}>
          <Text style={[styles.section, styles.fill]}>{t('screens.todo.progressTitle')}</Text>
          <Text style={styles.percent}>{progress}%</Text>
        </View>
        <Text style={styles.meta}>{t('screens.todo.progress', { completed, total })}</Text>
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={t('screens.todo.progressTitle')}
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          style={styles.track}
        >
          <View
            style={{ width: `${progress}%`, height: '100%', backgroundColor: colors.primary }}
          />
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

  const [expanded, setExpanded] = useState(filter !== 'all');
  const { width, fontScale } = useWindowDimensions();
  return (
    <View style={styles.tools}>
      <View style={[styles.controls, width / fontScale < 310 && styles.stacked]}>
        <View
          style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <TaskSymbol
            name="magnifyingglass"
            fallback={Search}
            size={19}
            color={colors.textSecondary}
          />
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
            onPress={() => setExpanded((value) => !value)}
            style={[
              styles.target,
              (expanded || filter !== 'all') && {
                backgroundColor: colors.surfaceSecondary,
                borderRadius: 10,
              },
            ]}
          >
            <TaskSymbol
              name="line.3.horizontal.decrease.circle"
              fallback={SlidersHorizontal}
              size={21}
            />
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={add}
          style={({ pressed }) => [
            styles.add,
            { backgroundColor: pressed ? colors.primaryPressed : colors.primary },
          ]}
        >
          <TaskSymbol name="plus" fallback={Plus} size={18} color={colors.white} />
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
              style={{
                color: selected ? colors.accent : colors.textSecondary,
                textAlign: 'center',
              }}
            >
              {t('planner.' + value)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  header: { gap: 16 },
  large: {
    color: colors.textPrimary,
    fontSize: 34,
    fontWeight: '700',
    lineHeight: 46,
    paddingRight: 46,
  },
  section: { color: colors.textPrimary, fontSize: 17, fontWeight: '600', lineHeight: 26 },
  percent: { color: colors.primary, fontSize: 17, fontWeight: '600' },
  meta: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  target: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.65 },
  progressCard: {
    padding: 16,
    gap: 3,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  track: {
    height: 6,
    borderRadius: 3,
    marginTop: 9,
    overflow: 'hidden',
    backgroundColor: colors.border,
  },
  tools: { gap: 10, marginBottom: 2 },
  controls: { flexDirection: 'row', gap: 10 },
  stacked: { flexDirection: 'column' },
  search: {
    flexDirection: 'row',
    flexGrow: 1,
    flexShrink: 1,
    alignItems: 'center',
    paddingLeft: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    minHeight: 46,
  },
  searchField: { borderWidth: 0, paddingHorizontal: 8, minHeight: 44 },
  add: {
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 12, padding: 4 },
  segment: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
