import { useTextStyle } from '@/theme/fonts';
import type { TypographyVariant } from '@/theme';
import { Text, type TextProps } from 'react-native';
import { useAppTheme } from '@/theme';

export type AppTextVariant = TypographyVariant;

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  tone?: 'primary' | 'secondary' | 'accent' | 'success' | 'warning' | 'error';
}

export function AppText({
  variant = 'body',
  tone = 'primary',
  style,
  children,
  ...rest
}: AppTextProps) {
  const { colors } = useAppTheme();
  const text =
    typeof children === 'string'
      ? children
      : Array.isArray(children)
        ? children.filter((child) => typeof child === 'string').join('')
        : '';
  const typeStyle = useTextStyle(variant, text);

  const colorMap: Record<NonNullable<AppTextProps['tone']>, string> = {
    primary: colors.textPrimary,
    secondary: colors.textSecondary,
    accent: colors.primaryPressed,
    success: colors.successText,
    warning: colors.warningText,
    error: colors.errorText,
  };

  const feedback =
    tone === 'success' || tone === 'warning' || tone === 'error'
      ? { backgroundColor: colors[`${tone}Background`] }
      : undefined;
  return (
    <Text style={[typeStyle, feedback, { color: colorMap[tone] }, style]} {...rest}>
      {children}
    </Text>
  );
}
