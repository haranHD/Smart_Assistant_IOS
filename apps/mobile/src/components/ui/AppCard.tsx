import { StyleSheet, View, type ViewProps } from 'react-native';
import { useAppTheme } from '@/theme';

export interface AppCardProps extends ViewProps {
  padded?: boolean;
}

export function AppCard({ padded = true, style, children, ...rest }: AppCardProps) {
  const { colors, radii, spacing } = useAppTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: radii.lg,
          padding: padded ? spacing.lg : 0,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
  },
});
