import { lightColors } from '@/theme/colors';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Delete, LockKeyhole } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import {
  cancelSetup,
  cancelChange,
  checkCurrent,
  finishPin,
  recover,
  unlock,
} from '@/services/api/session';
import { strongPin } from './pin';
import { vault } from './vault';

const copy = {
  unlock: ['Enter your PIN', 'பின் எண்ணை உள்ளிடவும்'],
  current: ['Enter current PIN', 'தற்போதைய பின் எண்ணை உள்ளிடவும்'],
  create: ['Create a six-digit PIN', 'ஆறு இலக்க பின் எண்ணை அமைக்கவும்'],
  confirm: ['Confirm your PIN', 'பின் எண்ணை மீண்டும் உள்ளிடவும்'],
  weak: ['Choose a less predictable PIN.', 'எளிதில் ஊகிக்க முடியாத எண்ணைத் தேர்ந்தெடுக்கவும்.'],
  mismatch: ['PINs did not match. Start again.', 'எண்கள் பொருந்தவில்லை. மீண்டும் முயலவும்.'],
  wrong: ['Incorrect PIN.', 'தவறான பின் எண்.'],
  blocked: ['Sign in with Apple to reset your PIN.', 'பின் எண்ணை மாற்ற ஆப்பிள் மூலம் உள்நுழையவும்.'],
  error: [
    'Could not finish. Check your connection and try again.',
    'இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.',
  ],
  forgot: ['Forgot PIN?', 'பின் எண்ணை மறந்துவிட்டீர்களா?'],
  cancel: ['Cancel', 'ரத்து செய்'],
  back: ['Delete digit', 'இலக்கத்தை நீக்கு'],
};
type Mode = 'unlock' | 'setup' | 'change';
type Stage = 'unlock' | 'current' | 'create' | 'confirm';
export function PinScreen({ mode }: { mode: Mode }) {
  const ta = useTranslation().i18n.language.startsWith('ta');
  const label = (k: keyof typeof copy) => copy[k][ta ? 1 : 0];
  const [stage, setStage] = useState<Stage>(
    mode === 'change' ? 'current' : mode === 'setup' ? 'create' : 'unlock',
  );
  const [digits, setDigits] = useState('');
  const first = useRef('');
  const [error, setError] = useState<keyof typeof copy>();
  const [busy, setBusy] = useState(true);
  const guard = useRef(false);
  const [limits, setLimits] = useState({ attempts: 0, until: 0 });
  const [now, tick] = useState(Date.now);
  const wait = Math.max(0, Math.ceil((limits.until - now) / 1000));
  const blocked = limits.attempts >= 10;
  const verifying = stage === 'current' || stage === 'unlock';
  const disabled = busy || (verifying && (blocked || wait > 0));
  async function readLimits() {
    const r = await vault?.status();
    if (r) {
      setLimits(r);
      tick(Date.now());
    }
  }
  useEffect(() => {
    if (mode === 'setup') setBusy(false);
    else
      void readLimits()
        .catch(() => setError('error'))
        .finally(() => setBusy(false));
    return () => {
      first.current = '';
    };
  }, [mode]);
  useEffect(() => {
    if (!wait) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [wait]);
  async function submit(value: string) {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    try {
      if (stage === 'create') {
        if (!strongPin(value)) {
          setError('weak');
          return;
        }
        first.current = value;
        setStage('confirm');
      } else if (stage === 'confirm') {
        const pin = first.current;
        first.current = '';
        if (value !== pin) {
          setError('mismatch');
          setStage('create');
          return;
        }
        await finishPin(pin, value);
      } else {
        const ok = stage === 'unlock' ? await unlock(value) : await checkCurrent(value);
        if (!ok) {
          await readLimits();
          setError('wrong');
        } else if (stage === 'current') {
          setStage('create');
          setLimits({ attempts: 0, until: 0 });
        }
      }
    } catch {
      setError('error');
      if (stage === 'confirm') setStage('create');
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  function press(key: string) {
    if (disabled || guard.current) return;
    setError(undefined);
    const next = key === 'back' ? digits.slice(0, -1) : digits + key;
    if (next.length === 6) {
      setDigits('');
      void submit(next);
    } else setDigits(next);
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: lightColors.background }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          alignItems: 'center',
          padding: 14,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: lightColors.authCard,
            borderRadius: 26,
            padding: 16,
            alignItems: 'center',
            gap: 14,
            borderWidth: 1,
            borderColor: lightColors.border,
          }}
        >
          <LockKeyhole color={lightColors.primary} size={34} />
          <Text
            accessibilityRole="header"
            style={{ textAlign: 'center', color: lightColors.textPrimary, fontSize: 21, fontWeight: '600' }}
          >
            {label(stage)}
          </Text>
          <View
            accessible
            accessibilityLabel={
              ta ? `6 இல் ${digits.length} இலக்கங்கள்` : `${digits.length} of 6 digits entered`
            }
            style={{ flexDirection: 'row', gap: 12 }}
          >
            {Array.from({ length: 6 }, (_, i) => (
              <View
                key={i}
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 7,
                  borderWidth: 1,
                  borderColor: lightColors.primary,
                  backgroundColor: i < digits.length ? lightColors.primary : lightColors.white,
                }}
              />
            ))}
          </View>
          {busy ? (
            <ActivityIndicator color={lightColors.primary} />
          ) : (
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: lightColors.authError, textAlign: 'center' }}
            >
              {blocked
                ? label('blocked')
                : wait
                  ? ta
                    ? `${wait} வினாடிகள் காத்திருக்கவும்`
                    : `Try again in ${wait} seconds`
                  : error
                    ? label(error)
                    : ' '}
            </Text>
          )}
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              width: '100%',
              justifyContent: 'space-between',
              rowGap: 8,
            }}
          >
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'].map((k) =>
              k ? (
                <Pressable
                  key={k}
                  disabled={disabled}
                  accessibilityRole="button"
                  accessibilityLabel={k === 'back' ? label('back') : k}
                  onPress={() => press(k)}
                  style={({ pressed }) => ({
                    width: '31%',
                    minHeight: 54,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 18,
                    backgroundColor: pressed ? lightColors.border : lightColors.surfaceSecondary,
                    opacity: disabled ? 0.5 : 1,
                  })}
                >
                  {k === 'back' ? (
                    <Delete color={lightColors.textPrimary} />
                  ) : (
                    <Text style={{ fontSize: 25, color: lightColors.textPrimary }}>{k}</Text>
                  )}
                </Pressable>
              ) : (
                <View key="space" style={{ width: '31%' }} />
              ),
            )}
          </View>
          {verifying ? (
            <Pressable
              disabled={busy}
              accessibilityRole="button"
              onPress={recover}
              style={{ padding: 14 }}
            >
              <Text style={{ color: lightColors.primary }}>{label('forgot')}</Text>
            </Pressable>
          ) : null}
          {mode !== 'unlock' ? (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              style={{ padding: 14 }}
              onPress={() => {
                if (mode === 'change') cancelChange();
                else {
                  setBusy(true);
                  void cancelSetup()
                    .catch(() => setError('error'))
                    .finally(() => setBusy(false));
                }
              }}
            >
              <Text style={{ color: lightColors.primary }}>{label('cancel')}</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
