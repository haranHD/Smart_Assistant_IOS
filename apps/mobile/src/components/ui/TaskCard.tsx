import { CheckCircle2, Circle, Repeat } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppCard } from './AppCard';
import { AppText } from './AppText';

export interface TaskCardProps {
  title: string;
  completed?: boolean;
  isRecurring?: boolean;
  onToggle?: () => void;
}

/**
 * Minimal To-Do row card. Intentionally omits dates per To-Do module specification,
 * showing only a minimal repeat indicator for recurring task occurrences.
 */
export function TaskCard({
  title,
  completed = false,
  isRecurring = false,
  onToggle,
}: TaskCardProps) {
  const { colors, spacing, layout } = useAppTheme();

  return (
    <AppCard padded={false}>
      <Pressable
        accessibilityRole="button"
        onPress={onToggle}
        style={({ pressed }) => [
          styles.row,
          {
            minHeight: layout.minTouchTarget + 8,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.md,
            opacity: pressed ? 0.75 : 1,
          },
        ]}
      >
        {completed ? (
          <CheckCircle2 size={layout.iconSizeMd} color={colors.success} />
        ) : (
          <Circle size={layout.iconSizeMd} color={colors.textSecondary} />
        )}
        <View style={styles.content}>
          <AppText
            variant="taskTitle"
            tone={completed ? 'secondary' : 'primary'}
            style={completed ? styles.completedText : undefined}
          >
            {title}
          </AppText>
        </View>
        {isRecurring ? (
          <Repeat
            size={layout.iconSizeSm}
            color={colors.textSecondary}
            accessibilityLabel="Recurring task"
          />
        ) : null}
      </Pressable>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  content: {
    flex: 1,
  },
  completedText: {
    textDecorationLine: 'line-through',
  },
});
