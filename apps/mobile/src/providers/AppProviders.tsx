import { Gate } from '@/features/auth/Gate';
import { GlassProvider } from '@/components/ui/GlassSurface';
import { getLocales } from 'expo-localization';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { Platform, useWindowDimensions } from 'react-native';
import {
  SafeAreaInsetsContext,
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { previewInsets } from '@/theme/previewInsets';
import { i18n, initializeI18n, resolveInitialLanguage } from '@/localization';
import { useAppPreferencesStore } from '@/store/useAppPreferencesStore';

function WebSafeArea({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const frame = previewInsets(
    typeof window !== 'undefined' && window.self !== window.top,
    width,
    height,
  );
  return (
    <SafeAreaInsetsContext.Provider
      value={frame && !insets.top ? { ...insets, top: frame.top } : insets}
    >
      {children}
    </SafeAreaInsetsContext.Provider>
  );
}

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
          {Platform.OS === 'web' ? (
            <WebSafeArea>
              <Gate>{children}</Gate>
            </WebSafeArea>
          ) : (
            <Gate>{children}</Gate>
          )}
        </GlassProvider>
      </I18nextProvider>
    </SafeAreaProvider>
  );
}
