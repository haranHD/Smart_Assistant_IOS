import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppCard } from './AppCard';
import { AppText } from './AppText';

export interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  badgeText?: string;
}

export function EmptyState({ title, description, icon, badgeText }: EmptyStateProps) {
  const { colors, radii, spacing } = useAppTheme();

  return (
    <AppCard style={styles.container}>
      {icon ? <View style={{ marginBottom: spacing.md }}>{icon}</View> : null}
      {badgeText ? (
        <View
          style={[
            styles.badge,
            {
              backgroundColor: colors.surfaceSecondary,
              borderRadius: radii.full,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              marginBottom: spacing.md,
            },
          ]}
        >
          <AppText variant="metadata" tone="accent">
            {badgeText}
          </AppText>
        </View>
      ) : null}
      <AppText variant="cardHeading" style={styles.centerText}>
        {title}
      </AppText>
      <AppText
        variant="description"
        tone="secondary"
        style={[styles.centerText, { marginTop: spacing.sm }]}
      >
        {description}
      </AppText>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
  },
  badge: {
    alignSelf: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
});
