import { useTextStyle } from '@/theme/fonts';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppText } from './AppText';

export interface AppTextInputProps extends TextInputProps {
  label?: string;
  errorMessage?: string;
}

export function AppTextInput({ label, errorMessage, style, ...rest }: AppTextInputProps) {
  const { colors, radii, spacing, layout } = useAppTheme();

  const inputStyle = useTextStyle(
    'input',
    rest.value || rest.defaultValue || rest.placeholder || '',
  );
  return (
    <View style={styles.container}>
      {label ? (
        <AppText variant="caption" tone="secondary" style={{ marginBottom: spacing.xs }}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textSecondary}
        style={[
          inputStyle,
          {
            minHeight: layout.minTouchTarget,
            backgroundColor: colors.surface,
            color: colors.textPrimary,
            borderColor: errorMessage ? colors.error : colors.border,
            borderWidth: 1,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
          },
          style,
        ]}
        {...rest}
      />
      {errorMessage ? (
        <AppText variant="caption" tone="error" style={{ marginTop: spacing.xs }}>
          {errorMessage}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
