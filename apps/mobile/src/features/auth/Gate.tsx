import { preview } from '@/config/preview';
import { signInError, signInMessage } from './signInError';
import { PinScreen } from '../security/PinScreen';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import * as Splash from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { boot, useSession } from '@/services/api/session';
import { ApiClientError } from '@/services/api/client';
import { PreferenceBridge } from '../settings/PreferenceBridge';
import { loadPrefs } from '../voice-assistant/services';
import { reconcile } from '../planner/notifications';
import Login from './Login';

function Account({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (count, e) =>
              count < 1 &&
              !(e instanceof ApiClientError && [401, 403, 429].includes(e.statusCode ?? 0)),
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
  const { i18n } = useTranslation();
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
    <SafeAreaView style={{ flex: 1, backgroundColor: '#EFF4F8' }}>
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
            backgroundColor: '#FFFFFFED',
            borderRadius: 26,
            borderWidth: 1,
            borderColor: '#D9E3EC',
          }}
        >
          <Text
            accessibilityRole="header"
            style={{ color: '#253C50', fontSize: 24, fontWeight: '600', textAlign: 'center' }}
          >
            Smart Note Assistant
          </Text>
          <Text style={{ color: '#466A84' }}>{ta ? 'தொடர உள்நுழையவும்' : 'Sign in to continue'}</Text>
          {recovery ? (
            <Text style={{ textAlign: 'center', color: '#253C50' }}>
              {ta
                ? 'புதிய பின் எண்ணை அமைக்க அதே ஆப்பிள் கணக்கில் உள்நுழையவும்.'
                : 'Use the same Apple account to set a new PIN.'}
            </Text>
          ) : null}
          <Login ta={ta} busy={busy} run={run} />
          {busy ? (
            <ActivityIndicator
              color="#466A84"
              accessibilityLabel={ta ? 'காத்திருக்கவும்' : 'Signing in'}
            />
          ) : null}
          {failed ? (
            <Text accessibilityRole="alert" style={{ color: '#923B40' }}>
              {signInMessage(failed, ta)}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
export function Gate({ children }: { children: ReactNode }) {
  if (preview) return <Account>{children}</Account>;
  return <AuthenticatedGate>{children}</AuthenticatedGate>;
}
function AuthenticatedGate({ children }: { children: ReactNode }) {
  const { current, step } = useSession();
  const ta = useTranslation().i18n.language.startsWith('ta');
  useEffect(() => {
    void boot();
  }, []);
  useEffect(() => {
    if (step !== 'boot') void Splash.hideAsync().catch(() => undefined);
  }, [step]);
  if (step === 'boot') return <ActivityIndicator />;
  if (step === 'storageError')
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Pressable accessibilityRole="button" style={{ padding: 20 }} onPress={() => void boot()}>
          <Text>
            {ta
              ? 'சாதனத்தைத் திறந்து மீண்டும் முயலவும்'
              : 'Unlock your device and tap to retry secure storage'}
          </Text>
        </Pressable>
      </SafeAreaView>
    );
  return (
    <>
      {current ? (
        <View key={current.userId} style={{ flex: 1, display: step === 'ready' ? 'flex' : 'none' }}>
          <Account>{children}</Account>
        </View>
      ) : null}
      {step === 'setup' || step === 'unlock' || step === 'change' ? (
        <PinScreen key={step} mode={step} />
      ) : null}
      {step === 'login' || step === 'recover' ? <SignIn /> : null}
    </>
  );
}
