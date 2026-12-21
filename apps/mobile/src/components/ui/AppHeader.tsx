import { Settings } from 'lucide-react-native';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppText } from './AppText';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onPressSettings?: () => void;
  settingsAccessibilityLabel?: string;
}

export function AppHeader({
  title,
  subtitle,
  onPressSettings,
  settingsAccessibilityLabel = 'Settings',
}: AppHeaderProps) {
  const { width, fontScale } = useWindowDimensions();
  const { colors, spacing, layout } = useAppTheme();

  return (
    <View style={[styles.container, { paddingBottom: spacing.md }]}>
      <View style={styles.titleBlock}>
        <AppText
          variant={width / fontScale < 375 ? 'secondaryTitle' : 'mainTitle'}
          accessibilityRole="header"
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="description" tone="secondary" style={{ marginTop: spacing.xs }}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {onPressSettings ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={settingsAccessibilityLabel}
          onPress={onPressSettings}
          style={({ pressed }) => [
            styles.iconButton,
            {
              minWidth: layout.minTouchTarget,
              minHeight: layout.minTouchTarget,
              opacity: pressed ? 0.6 : 1,
            },
          ]}
        >
          <Settings size={layout.iconSizeMd} color={colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
