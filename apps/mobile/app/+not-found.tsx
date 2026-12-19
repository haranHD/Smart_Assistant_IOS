import { Stack, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppButton, AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';

export default function NotFoundScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { spacing } = useAppTheme();

  return (
    <ScreenContainer scrollable={false}>
      <Stack.Screen options={{ title: t('common.notFoundTitle') }} />
      <View style={[styles.container, { gap: spacing.lg }]}>
        <AppText style={{ textAlign: 'center' }}>{t('common.notFoundHelp')}</AppText>
        <AppButton title={t('common.notFoundAction')} onPress={() => router.replace('/')} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
