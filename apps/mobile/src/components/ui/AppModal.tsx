import { useProtectedVisible } from '@/features/lifecycle/visibility';
import { ModalSafeArea } from '@/components/layout/ModalSafeArea';
import { SafeAreaView } from 'react-native-safe-area-context';
import { glass } from '@/theme/glass';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { useReducedMotion } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Modal, ScrollView, Pressable, StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/theme';
import { AppText } from './AppText';

export interface AppModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function AppModal({ visible, title, onClose, children }: AppModalProps) {
  const reduce = useReducedMotion();
  const { t } = useTranslation();
  const { colors, radii, spacing, layout } = useAppTheme();

  return (
    <Modal
      visible={useProtectedVisible() && visible}
      transparent
      animationType={reduce ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <ModalSafeArea>
        <SafeAreaView style={styles.backdrop}>
          <GlassSurface
            kind="sheet"
            style={[
              styles.sheet,
              {
                borderRadius: radii.lg,
                padding: spacing.lg,
              },
            ]}
          >
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={[styles.header, { marginBottom: spacing.md }]}>
                <AppText variant="sectionHeading" style={styles.title}>
                  {title}
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('common.cancel')}
                  onPress={onClose}
                  style={{
                    minWidth: layout.minTouchTarget,
                    minHeight: layout.minTouchTarget,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={layout.iconSizeMd} color={colors.textSecondary} />
                </Pressable>
              </View>
              {children}
            </ScrollView>
          </GlassSurface>
        </SafeAreaView>
      </ModalSafeArea>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: glass.scrim,
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    maxHeight: '90%',
    width: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    flex: 1,
  },
});
