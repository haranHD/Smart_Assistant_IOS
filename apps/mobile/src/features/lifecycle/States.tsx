import { lightColors } from '@/theme/colors';
import { ActivityIndicator, Image, Linking, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  CircleCheck,
  FileText,
  RefreshCw,
  Search,
  ServerOff,
  WifiOff,
  Wrench,
  Download,
} from 'lucide-react-native';
import { AppButton, AppText, AppCard } from '@/components/ui';
import type { Kind } from '../planner/model';
import { useOnline, checkNetwork } from './connection';
import { failureKind } from './policy';
import mark from '../../../assets/images/note-mark.png';

const center = { alignItems: 'center', justifyContent: 'center', gap: 12 } as const;
const blue = lightColors.primary;
export function Brand() {
  return (
    <>
      <Image source={mark} style={{ width: 66, height: 66 }} />
      <AppText accessibilityRole="header" variant="sectionHeading" style={{ textAlign: 'center' }}>
        Smart Note Assistant
      </AppText>
    </>
  );
}
export function Initializing({ session = false }: { session?: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={{ ...center, flex: 1, backgroundColor: lightColors.background }}>
      <Brand />
      <ActivityIndicator color={blue} />
      <AppText tone="secondary" accessibilityLiveRegion="polite">
        {t(session ? 'lifecycle.validating' : 'lifecycle.starting')}
      </AppText>
    </View>
  );
}
export function OfflineBanner({ inset = false }: { inset?: boolean }) {
  const online = useOnline();
  const { t } = useTranslation();
  const [checking, set] = useState(false);
  if (online) return null;
  return (
    <SafeAreaView edges={inset ? ['top'] : []} style={{ backgroundColor: lightColors.background }}>
      <View
        style={{
          ...center,
          flexDirection: 'row',
          paddingHorizontal: 12,
          borderBottomColor: lightColors.border,
          borderBottomWidth: 1,
        }}
      >
        <WifiOff size={18} color={blue} />
        <AppText accessibilityRole="alert" style={{ flex: 1 }} variant="description">
          {t('lifecycle.offline')}
        </AppText>
        <Pressable
          accessibilityRole="button"
          disabled={checking}
          style={{ paddingVertical: 13, maxWidth: '44%' }}
          onPress={() => {
            set(true);
            void checkNetwork().finally(() => set(false));
          }}
        >
          <AppText variant="button" style={{ color: blue }}>
            {t('lifecycle.retry')}
          </AppText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
export function RequestFailure({
  error,
  retry,
  busy,
}: {
  error: unknown;
  retry: () => unknown;
  busy?: boolean;
}) {
  const { t } = useTranslation();
  const online = useOnline();
  if (!online) return null;
  return (
    <AppCard style={center}>
      <ServerOff color={blue} size={24} />
      <AppText accessibilityRole="alert" style={{ textAlign: 'center' }}>
        {t('lifecycle.' + failureKind(error))}
      </AppText>
      <AppButton
        variant="secondary"
        loading={busy}
        title={t('lifecycle.retry')}
        onPress={() => void retry()}
      />
    </AppCard>
  );
}
export function Empty({
  kind,
  filtered,
  action,
}: {
  kind: Kind;
  filtered: boolean;
  action: () => void;
}) {
  const { t } = useTranslation();
  const Icon = filtered
    ? Search
    : { todo: CircleCheck, repetitive: RefreshCw, details: FileText, reminder: Bell }[kind];
  return (
    <AppCard style={{ ...center, paddingVertical: 24 }}>
      <Icon size={26} strokeWidth={1.6} color={blue} />
      <AppText variant="cardHeading" style={{ textAlign: 'center' }}>
        {t(filtered ? 'planner.none' : 'screens.' + kind + '.emptyTitle')}
      </AppText>
      <AppButton
        variant="secondary"
        title={t(
          filtered
            ? 'lifecycle.showAll'
            : 'lifecycle.' +
                {
                  todo: 'addTodo',
                  details: 'addDetails',
                  repetitive: 'addRepetitive',
                  reminder: 'addReminder',
                }[kind],
        )}
        onPress={action}
      />
    </AppCard>
  );
}
export function Skeleton({ kind }: { kind: Kind | 'settings' }) {
  const { t } = useTranslation();
  const online = useOnline();
  if (!online) return null;
  const settings = kind === 'settings';
  const block = { backgroundColor: lightColors.border, borderRadius: 7 };
  return (
    <View
      testID={'skeleton-' + kind}
      accessible
      accessibilityState={{ busy: true }}
      accessibilityLabel={t('lifecycle.loading')}
      style={{ gap: 12 }}
    >
      {[0, 1, 2].map((i) => (
        <AppCard key={i} style={{ gap: 16 }}>
          {Array.from({ length: settings && i > 0 ? 3 : 1 }, (_, j) => (
            <View key={j} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {(settings || kind === 'todo' || kind === 'repetitive') && (
                <View
                  style={{
                    ...block,
                    width: settings && !i ? 44 : 22,
                    aspectRatio: 1,
                    borderRadius: settings && !i ? 22 : 8,
                  }}
                />
              )}
              <View style={{ flex: 1, gap: 10 }}>
                <View style={{ ...block, height: 15, width: i === 1 ? '55%' : '72%' }} />
                {(!settings || !i) && (
                  <View
                    style={{
                      ...block,
                      height: 11,
                      width: kind === 'details' ? '93%' : '43%',
                      opacity: 0.7,
                    }}
                  />
                )}
                {kind === 'details' && (
                  <View style={{ ...block, height: 11, width: '62%', opacity: 0.7 }} />
                )}
              </View>
              {kind !== 'details' && (
                <View style={{ ...block, width: settings ? 12 : 32, height: 14 }} />
              )}
            </View>
          ))}
          {kind === 'reminder' && <View style={{ ...block, height: 32, width: '48%' }} />}
        </AppCard>
      ))}
    </View>
  );
}
export function PermissionSettings({
  feature,
}: {
  feature: 'microphone' | 'notifications' | 'biometric';
}) {
  const { t } = useTranslation();
  const [failed, set] = useState(false);
  if (Platform.OS !== 'ios')
    return feature === 'microphone' && Platform.OS === 'web' ? (
      <AppText>{t('lifecycle.site')}</AppText>
    ) : null;
  return (
    <>
      {feature === 'biometric' && <AppText>{t('lifecycle.biometric')}</AppText>}
      <AppButton
        title={t('account.openSettings')}
        variant="ghost"
        onPress={() => void Linking.openSettings().catch(() => set(true))}
      />
      {failed && <AppText accessibilityRole="alert">{t('lifecycle.settingsFailed')}</AppText>}
    </>
  );
}
// Only mount with a trusted service status and a working retry or update action.
export function ServiceScreen({
  mode,
  action,
}: {
  mode: 'maintenance' | 'update';
  action: () => void;
}) {
  const { t } = useTranslation();
  const Icon = mode === 'maintenance' ? Wrench : Download;
  return (
    <SafeAreaView style={{ ...center, flex: 1, padding: 20, backgroundColor: lightColors.background }}>
      <AppCard style={center}>
        <Icon color={blue} />
        <AppText style={{ textAlign: 'center' }}>{t('lifecycle.' + mode)}</AppText>
        <AppButton
          title={t(mode === 'maintenance' ? 'lifecycle.retry' : 'lifecycle.updateAction')}
          onPress={action}
        />
      </AppCard>
    </SafeAreaView>
  );
}
