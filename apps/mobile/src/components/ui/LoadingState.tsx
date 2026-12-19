import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppText } from './AppText';

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message }: LoadingStateProps) {
  const { colors, spacing } = useAppTheme();

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? (
        <AppText variant="caption" tone="secondary" style={{ marginTop: spacing.md }}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
