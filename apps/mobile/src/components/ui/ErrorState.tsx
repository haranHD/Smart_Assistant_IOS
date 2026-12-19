import { AlertCircle } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppButton } from './AppButton';
import { AppCard } from './AppCard';
import { AppText } from './AppText';

export interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({ message, onRetry, retryLabel = 'Retry' }: ErrorStateProps) {
  const { colors, spacing, layout } = useAppTheme();

  return (
    <AppCard style={styles.container}>
      <AlertCircle size={layout.iconSizeLg} color={colors.error} />
      <AppText variant="body" tone="error" style={[styles.message, { marginTop: spacing.sm }]}>
        {message}
      </AppText>
      {onRetry ? (
        <View style={{ marginTop: spacing.md }}>
          <AppButton title={retryLabel} variant="secondary" onPress={onRetry} />
        </View>
      ) : null}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    textAlign: 'center',
  },
});
