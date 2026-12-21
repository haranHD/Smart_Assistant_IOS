import { useGlass } from '@/components/ui/GlassSurface';
import { useState } from 'react';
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

  const surface = useGlass();
  const [focused, setFocused] = useState(false);
  const inputStyle = useTextStyle(
    'input',
    rest.value || rest.defaultValue || rest.placeholder || '',
  );
  return (
    <View style={styles.container}>
      {label ? (
        <AppText variant="metadata" style={{ marginBottom: spacing.sm }}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        accessibilityLabel={label || rest.placeholder}
        keyboardAppearance="light"
        placeholderTextColor={colors.textSecondary}
        style={[
          inputStyle,
          {
            minHeight: layout.minTouchTarget,
            backgroundColor: surface.input,
            color: colors.textPrimary,
            borderColor: errorMessage ? colors.error : focused ? colors.primary : colors.border,
            borderWidth: 1,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.sm,
          },
          style,
        ]}
        {...rest}
        onFocus={(event) => {
          setFocused(true);
          rest.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          rest.onBlur?.(event);
        }}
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
