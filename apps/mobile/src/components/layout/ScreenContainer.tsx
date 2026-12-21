import { Reflection } from '@/components/ui/GlassSurface';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/theme';

export interface ScreenContainerProps {
  children: ReactNode;
  scrollable?: boolean;
  form?: boolean;
}

export function ScreenContainer({
  children,
  scrollable = true,
  form = false,
}: ScreenContainerProps) {
  const { colors, spacing } = useAppTheme();

  const content = scrollable ? (
    <ScrollView
      automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.md,
          paddingBottom: form ? spacing.lg : 96,
        },
      ]}
      keyboardDismissMode={form && Platform.OS === 'ios' ? 'interactive' : 'none'}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, { paddingHorizontal: spacing.lg, paddingTop: spacing.md }]}>
      {children}
    </View>
  );

  return (
    <SafeAreaView
      edges={form ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      style={[styles.fill, { backgroundColor: colors.background }]}
    >
      <Reflection strength={0.35} />
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' && !scrollable ? 'padding' : undefined}
      >
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
});
