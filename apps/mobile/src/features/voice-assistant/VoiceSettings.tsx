import { lightColors } from '@/theme';
import { useEffect, useState } from 'react';
import { AppState, View, Platform, Switch } from 'react-native';
import { getRecordingPermissionsAsync } from 'expo-audio';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components/ui';
import { output, savePrefs, useVoicePrefs } from './services';
import type { Voice } from './logic';
export function Options<T extends string>({
  items,
  value,
  select,
}: {
  items: readonly T[];
  value: T;
  select: (v: T) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.map((k) => (
        <AppButton
          key={k}
          title={t('voice.' + k, { defaultValue: k + '×' })}
          accessibilityState={{ selected: value === k }}
          variant={value === k ? 'primary' : 'secondary'}
          onPress={() => select(k)}
        />
      ))}
    </View>
  );
}
export function VoiceSettings() {
  const { t } = useTranslation();
  const { value: p, failed } = useVoicePrefs();
  const [voices, set] = useState<Voice[]>([]);
  const [status, permission] = useState('unknown');
  async function refreshPermission() {
    try {
      permission(
        Platform.OS === 'web'
          ? (await navigator.permissions.query({ name: 'microphone' as PermissionName })).state
          : (await getRecordingPermissionsAsync()).status,
      );
    } catch {
      permission('unknown');
    }
  }
  async function refresh() {
    void refreshPermission();
    set(await output.voices().catch(() => []));
  }
  useEffect(() => {
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshPermission();
    });
    return () => subscription.remove();
  }, []);
  const choices = voices.filter((v) => v.language.toLowerCase().startsWith(p.output));
  return (
    <View style={{ gap: 12, padding: 16, borderRadius: 18, backgroundColor: lightColors.surface }}>
      <AppText variant="sectionHeading">{t('voice.modalTitle')}</AppText>
      <AppText>{t('voice.input')}</AppText>
      <Options
        items={['en', 'ta', 'auto'] as const}
        value={p.input}
        select={(input) => savePrefs({ input })}
      />
      <AppText>{t('voice.output')}</AppText>
      <Switch
        accessibilityLabel={t('voice.output')}
        value={p.enabled}
        onValueChange={(enabled) => savePrefs({ enabled })}
      />
      {p.enabled && (
        <>
          <Options
            items={['en', 'ta'] as const}
            value={p.output}
            select={(language) => savePrefs({ output: language })}
          />
          {choices.length ? (
            choices.map((v) => (
              <AppButton
                key={v.identifier}
                title={v.name + ' · ' + v.language}
                accessibilityState={{ selected: p[p.output] === v.identifier }}
                variant={p[p.output] === v.identifier ? 'primary' : 'secondary'}
                onPress={() => savePrefs({ [p.output]: v.identifier })}
              />
            ))
          ) : (
            <AppText>{t('voice.missing')}</AppText>
          )}
          <AppText>{t('voice.rate')}</AppText>
          <Options
            items={['0.75', '1', '1.25']}
            value={String(p.rate)}
            select={(v) => savePrefs({ rate: Number(v) })}
          />
        </>
      )}
      <AppText>{t('voice.mic') + ' · ' + t('voice.' + status)}</AppText>
      <AppButton title={t('voice.refresh')} onPress={() => void refresh()} />
      {failed && <AppText tone="error">{t('voice.storage')}</AppText>}
    </View>
  );
}
