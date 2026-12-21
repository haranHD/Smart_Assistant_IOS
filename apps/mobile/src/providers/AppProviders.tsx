import { GlassProvider } from '@/components/ui/GlassSurface';
import { loadPrefs } from '@/features/voice-assistant/services';
import { ApiClientError } from '@/services/api/client';
import { PreferenceBridge } from '@/features/settings/PreferenceBridge';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Platform } from 'react-native';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { i18n, initializeI18n, resolveInitialLanguage } from '@/localization';
import { useAppPreferencesStore } from '@/store/useAppPreferencesStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (count, error) =>
        count < 1 && !(error instanceof ApiClientError && error.statusCode === 429),
      staleTime: 30_000,
    },
  },
});

export function AppProviders({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const setLanguage = useAppPreferencesStore((state) => state.setLanguage);

  useEffect(() => {
    void loadPrefs();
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
      <QueryClientProvider client={queryClient}>
        <I18nextProvider i18n={i18n}>
          <PreferenceBridge />
          <StatusBar style="dark" />
          <GlassProvider>{children}</GlassProvider>
        </I18nextProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
