import { glass } from '@/theme/glass';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import { useAppTheme } from '@/theme';
import { AppText } from './AppText';

export interface AppButtonProps extends Omit<PressableProps, 'style'> {
  title: string;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  style?: ViewStyle;
}

export function AppButton({
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  ...rest
}: AppButtonProps) {
  const { colors, radii, spacing, layout } = useAppTheme();

  const backgroundMap = {
    primary: colors.primary,
    secondary: colors.surfaceSecondary,
    danger: colors.danger,
    ghost: 'transparent',
  } as const;

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? colors.white
      : variant === 'ghost'
        ? colors.primaryPressed
        : colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      aria-pressed={rest.accessibilityState?.selected}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        {
          minHeight: layout.minTouchTarget,
          borderRadius: radii.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          backgroundColor:
            pressed && variant === 'primary' ? colors.primaryPressed : backgroundMap[variant],
          opacity: disabled || loading ? 0.55 : pressed && variant !== 'primary' ? 0.8 : 1,
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <AppText variant="button" style={{ color: textColor, flexShrink: 1, textAlign: 'center' }}>
          {rest.accessibilityState?.selected ? '✓ ' : ''}
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    ...glass.shadow,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    borderTopColor: glass.buttonRim,
  },
  base: {
    maxWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
});
