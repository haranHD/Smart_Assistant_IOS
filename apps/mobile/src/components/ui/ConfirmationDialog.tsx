import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppButton } from './AppButton';
import { AppModal } from './AppModal';
import { AppText } from './AppText';

export interface ConfirmationDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const { spacing } = useAppTheme();

  return (
    <AppModal visible={visible} title={title} onClose={onCancel}>
      <AppText variant="body" tone="secondary">
        {message}
      </AppText>
      <View style={[styles.actions, { marginTop: spacing.xl, gap: spacing.md }]}>
        <AppButton
          title={cancelLabel}
          variant="secondary"
          onPress={onCancel}
          style={styles.button}
        />
        <AppButton
          title={confirmLabel}
          variant={destructive ? 'danger' : 'primary'}
          onPress={onConfirm}
          style={styles.button}
        />
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  button: {
    flex: 1,
  },
});
