import { Gate } from '@/features/auth/Gate';
import { GlassProvider } from '@/components/ui/GlassSurface';
import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Platform } from 'react-native';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { i18n, initializeI18n, resolveInitialLanguage } from '@/localization';
import { useAppPreferencesStore } from '@/store/useAppPreferencesStore';

export function AppProviders({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const setLanguage = useAppPreferencesStore((state) => state.setLanguage);

  useEffect(() => {
    let mounted = true;
    const deviceTag = getLocales()[0]?.languageTag;
    const initialLang = resolveInitialLanguage(deviceTag);

    void initializeI18n(initialLang).then(() => {
      if (mounted) {
        setLanguage(initialLang);
        setIsReady(true);
      }
    });

    return () => {
      mounted = false;
    };
  }, [setLanguage]);

  if (!isReady) {
    return null;
  }

  return (
    <SafeAreaProvider initialMetrics={Platform.OS === 'ios' ? initialWindowMetrics : undefined}>
      <I18nextProvider i18n={i18n}>
        <StatusBar style="dark" />
        <GlassProvider>
          <Gate>{children}</Gate>
        </GlassProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
