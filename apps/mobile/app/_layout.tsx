import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { bundledFonts, InterReady } from '@/theme/fonts';
import { AppText } from '@/components/ui/AppText';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppProviders } from '@/providers/AppProviders';
import { useAppTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { t } = useTranslation();
  const { colors } = useAppTheme();

  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerBackButtonDisplayMode: 'minimal',
        headerTitle: ({ children }) => (
          <AppText
            variant="sectionHeading"
            accessibilityRole="header"
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.35}
          >
            {children}
          </AppText>
        ),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="settings/index"
        options={{
          title: t('screens.settings.title'),
          headerBackButtonDisplayMode: 'minimal',
        }}
      />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts(bundledFonts);
  useEffect(() => {
    if (error) console.warn('Inter unavailable. Using system typography.', error);
  }, [error]);
  // On static web pages Expo may register a face before its bytes are ready.
  const [webReady, setWebReady] = useState<boolean | null>(null);
  const web = typeof document !== 'undefined' && !!document.fonts;
  useEffect(() => {
    if (!web || !loaded) return;
    let mounted = true;
    Promise.all(Object.keys(bundledFonts).map((name) => document.fonts.load('16px "' + name + '"')))
      .then((faces) => {
        if (mounted) setWebReady(faces.every((f) => f.length > 0));
      })
      .catch(() => {
        if (mounted) setWebReady(false);
      });
    return () => {
      mounted = false;
    };
  }, [web, loaded]);
  if (!error && (!loaded || (web && webReady === null))) return null;
  return (
    <InterReady.Provider value={loaded && webReady !== false}>
      <AppProviders>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <RootNavigator />
        </GestureHandlerRootView>
      </AppProviders>
    </InterReady.Provider>
  );
}
