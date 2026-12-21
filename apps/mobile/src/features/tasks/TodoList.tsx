import { GlassSurface, Reflection } from '@/components/ui/GlassSurface';
import { useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { SlidersHorizontal, Plus, Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText, AppTextInput } from '@/components/ui';
import { lightColors as colors, useAppTheme } from '@/theme';
import { TaskSymbol } from './TaskChrome';

const circumference = 2 * Math.PI * 29;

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
  const { width, fontScale } = useWindowDimensions();
  const fraction = total > 0 ? Math.min(1, Math.max(0, completed / total)) : 0;
  const progress = Math.round(fraction * 100);
  const diameter = 64 * Math.max(1, Math.min(fontScale, 1.5));
  const large = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [0, 38], [1, 0], 'clamp'),
    transform: [{ translateY: interpolate(offset.value, [0, 46], [0, 8], 'clamp') }],
  }));
  return (
    <View style={styles.header}>
      <Animated.View style={large}>
        <AppText
          variant="mainTitle"
          accessibilityRole="header"
          style={[
            styles.large,
            title.length > 10 && { fontSize: Math.min(34, width / 12), lineHeight: 40 },
          ]}
        >
          {title}
        </AppText>
      </Animated.View>
      <GlassSurface kind="progress" style={styles.progressCard}>
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.reflection]}>
          <Reflection />
        </View>
        <View style={styles.fill}>
          <AppText variant="taskTitle" style={styles.section}>
            {t('screens.todo.progressTitle')}
          </AppText>
          <AppText variant="metadata" style={styles.meta}>
            {t('screens.todo.progress', { completed, total })}
          </AppText>
        </View>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('screens.todo.progressTitle')}
          accessibilityValue={{ min: 0, max: 100, now: progress }}
          style={[styles.ring, { width: diameter, height: diameter }]}
        >
          <Svg
            width={diameter}
            height={diameter}
            viewBox="0 0 64 64"
            style={StyleSheet.absoluteFill}
          >
            <Circle cx={32} cy={32} r={29} fill="none" stroke={colors.track} strokeWidth={6} />
            {fraction > 0 && (
              <Circle
                cx={32}
                cy={32}
                r={29}
                fill="none"
                stroke={colors.success}
                strokeWidth={6}
                strokeLinecap="round"
                strokeDasharray={[circumference, circumference]}
                strokeDashoffset={circumference * (1 - fraction)}
                transform="rotate(-90 32 32)"
              />
            )}
          </Svg>
          <AppText
            variant="progress"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.5}
            style={styles.percent}
          >
            {progress}%
          </AppText>
        </View>
      </GlassSurface>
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
    lineHeight: 46,
    paddingRight: 46,
  },
  section: { color: colors.textPrimary, fontSize: 17, lineHeight: 26 },
  percent: { color: colors.primary, fontSize: 15, lineHeight: 22 },
  meta: { color: colors.primary, fontSize: 13, lineHeight: 20, marginTop: 3 },
  target: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.65 },
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderRadius: 16,
  },
  reflection: { borderRadius: 15, overflow: 'hidden' },
  ring: { alignItems: 'center', justifyContent: 'center' },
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
