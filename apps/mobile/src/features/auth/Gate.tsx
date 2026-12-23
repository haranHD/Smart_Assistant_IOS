import { lightColors } from '@/theme/colors';
import { AppText } from '@/components/ui';
import { setAppLanguage } from '@/localization';
import { Brand, OfflineBanner, Initializing, RequestFailure } from '../lifecycle/States';
import { ProtectedVisible } from '../lifecycle/visibility';
import { useNetworkMonitor, useOnline } from '../lifecycle/connection';
import { retryRead } from '../lifecycle/policy';
import { preview } from '@/config/preview';
import { signInError, signInMessage } from './signInError';
import { PinScreen } from '../security/PinScreen';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  Text,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as Splash from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { boot, renew, useSession } from '@/services/api/session';

import { PreferenceBridge } from '../settings/PreferenceBridge';
import { loadPrefs } from '../voice-assistant/services';
import { reconcile } from '../planner/notifications';
import Login from './Login';

function Account({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          mutations: { networkMode: 'always', retry: false },
          queries: {
            networkMode: preview ? 'always' : 'online',
            refetchOnReconnect: (query) => (query.state.status === 'error' ? 'always' : true),
            retry: retryRead,
            staleTime: 30000,
          },
        },
      }),
  );
  useEffect(() => {
    void loadPrefs();
    return () => {
      client.clear();
      if (!preview) void reconcile([]);
    };
  }, [client]);
  return (
    <QueryClientProvider client={client}>
      <PreferenceBridge />
      {children}
    </QueryClientProvider>
  );
}
function SignIn() {
  const recovery = useSession((s) => s.step === 'recover');
  const { i18n, t } = useTranslation();
  const expired = useSession((s) => s.expired);
  const [privacy, showPrivacy] = useState(false);
  const online = useOnline();
  const ta = i18n.language.startsWith('ta');
  const guard = useRef(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<ReturnType<typeof signInError>>();

  async function run(action: () => Promise<void>) {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    setFailed(undefined);
    try {
      await action();
    } catch (e) {
      if ((e as { code?: string })?.code !== 'ERR_REQUEST_CANCELED') setFailed(signInError(e));
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: lightColors.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}
      >
        <View
          style={{
            maxWidth: 400,
            width: '100%',
            alignItems: 'center',
            padding: 24,
            gap: 18,
            backgroundColor: lightColors.authCard,
            borderRadius: 26,
            borderWidth: 1,
            borderColor: lightColors.border,
          }}
        >
          <Brand />
          <AppText tone="secondary" style={{ textAlign: 'center' }}>
            {t(expired ? 'lifecycle.expired' : 'lifecycle.intro')}
          </AppText>
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: lightColors.surfaceSecondary,
              borderRadius: 16,
              padding: 4,
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            {(['en', 'ta'] as const).map((lang) => {
              const selected = ta === (lang === 'ta');
              return (
                <Pressable
                  key={lang}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => void setAppLanguage(lang)}
                  style={{
                    backgroundColor: selected ? lightColors.white : 'transparent',
                    borderRadius: 13,
                    paddingVertical: 11,
                    paddingHorizontal: 16,
                  }}
                >
                  <AppText variant="button" style={{ color: selected ? lightColors.primaryPressed : lightColors.muted }}>
                    {lang === 'ta' ? 'தமிழ்' : 'English'}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          {recovery ? (
            <Text style={{ textAlign: 'center', color: lightColors.textPrimary }}>
              {ta
                ? 'புதிய பின் எண்ணை அமைக்க அதே ஆப்பிள் கணக்கில் உள்நுழையவும்.'
                : 'Use the same Apple account to set a new PIN.'}
            </Text>
          ) : null}
          <Login ta={ta} busy={busy || !online} run={run} />
          {busy ? (
            <ActivityIndicator
              color={lightColors.primary}
              accessibilityLabel={ta ? 'காத்திருக்கவும்' : 'Signing in'}
            />
          ) : null}
          {failed && online ? (
            <Text accessibilityRole="alert" style={{ color: lightColors.authError }}>
              {signInMessage(
                failed,
                ta,
                __DEV__ &&
                  Platform.OS === 'web' &&
                  typeof window !== 'undefined' &&
                  window.location.hostname === 'localhost',
              )}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: privacy }}
            style={{ paddingVertical: 12 }}
            onPress={() => showPrivacy(!privacy)}
          >
            <AppText
              variant="description"
              style={{ textDecorationLine: 'underline', color: lightColors.primary }}
            >
              {t('account.privacy')}
            </AppText>
          </Pressable>
          {privacy &&
            ['storage', 'dictation', 'images', 'system', 'owner'].map((k) => (
              <View key={k} style={{ width: '100%', gap: 4 }}>
                <AppText variant="button">{t('account.' + k + 'Q')}</AppText>
                <AppText variant="description" tone="secondary">
                  {t('account.' + k + 'A')}
                </AppText>
              </View>
            ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function Gate({ children }: { children: ReactNode }) {
  useNetworkMonitor();
  const { current, step, validation } = useSession();
  const [active, setActive] = useState(
    !AppState.currentState || AppState.currentState === 'active',
  );
  const online = useOnline();
  const previous = useRef(online);
  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!previous.current && online && current && validation === 'failed')
      void renew(current).catch(() => {});
    previous.current = online;
  }, [current, online, validation]);
  const visible = active && (preview || (step === 'ready' && !validation));
  const ta = useTranslation().i18n.language.startsWith('ta');
  useEffect(() => {
    if (!preview) void boot();
  }, []);
  useEffect(() => {
    if (preview || step !== 'boot') void Splash.hideAsync().catch(() => undefined);
  }, [step]);
  if (preview)
    return (
      <ProtectedVisible.Provider value={visible}>
        <View style={{ flex: 1, display: visible ? 'flex' : 'none' }}>
          <OfflineBanner inset />
          <Account>{children}</Account>
        </View>
      </ProtectedVisible.Provider>
    );
  if (step === 'boot') return <Initializing />;
  if (step === 'storageError')
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: lightColors.background }}>
        <Pressable accessibilityRole="button" style={{ padding: 20 }} onPress={() => void boot()}>
          <Text style={{ color: lightColors.textPrimary }}>
            {ta
              ? 'சாதனத்தைத் திறந்து மீண்டும் முயலவும்'
              : 'Unlock your device and tap to retry secure storage'}
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  return (
    <View style={{ flex: 1, backgroundColor: lightColors.background }}>
      <OfflineBanner inset />
      {current ? (
        <View
          key={current.sessionId}
          style={{ flex: 1, display: visible ? 'flex' : 'none' }}
          accessibilityElementsHidden={!visible}
          importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
        >
          <ProtectedVisible.Provider value={visible}>
            <Account>{children}</Account>
          </ProtectedVisible.Provider>
        </View>
      ) : null}
      {step === 'ready' && current && validation === 'pending' && <Initializing session />}
      {step === 'ready' && current && validation === 'failed' && (
        <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
          <RequestFailure
            error={{ code: 'ERR_NETWORK' }}
            retry={() => renew(current).catch(() => {})}
          />
        </View>
      )}
      {step === 'setup' || step === 'unlock' || step === 'change' ? (
        <PinScreen key={step} mode={step} />
      ) : null}
      {step === 'login' || step === 'recover' ? <SignIn /> : null}
    </View>
  );
}
