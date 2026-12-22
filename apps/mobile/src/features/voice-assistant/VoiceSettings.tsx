import { usePagePopup } from '@/components/ui/SavePopup';
import { preview } from '@/config/preview';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { AppState, View, Platform, Switch } from 'react-native';
import { getRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components/ui';
import { output, savePrefs, useVoicePrefs } from './services';
import { selectVoice, type Voice } from './logic';
import { playTamilReview } from './tamilReview';
import { neuralReplay, paired } from './previewSpeech';
export function Options<T extends string>({
  items,
  value,
  select,
  input = false,
}: {
  items: readonly T[];
  value: T;
  select: (v: T) => void;
  input?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {items.map((k) => (
        <AppButton
          key={k}
          title={t('voice.' + (input && k === 'ta' ? 'tanglish' : k), { defaultValue: k + '×' })}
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
  const show = usePagePopup();
  const persist = (change: Parameters<typeof savePrefs>[0]) => savePrefs(change, show);
  const { value: p, failed } = useVoicePrefs();
  const [voices, set] = useState<Voice[]>([]);
  const [status, permission] = useState('unknown');
  const focused = useIsFocused();
  const active = useRef(0);
  const clip = useRef<AbortController | null>(null);
  const [playing, play] = useState(false);
  const [error, report] = useState(false);
  const sample = t('voice.sampleText', { lng: p.output });
  const selected = selectVoice(voices, p, sample);
  const pcVoice =
    preview &&
    paired() &&
    (p.output === 'en' && p.englishReplay
      ? 'ljspeech'
      : p.output === 'ta' && p.neuralReplay && p.confirmation !== 'device'
        ? (p.confirmation ?? 'valluvar')
        : undefined);
  const stop = useCallback(() => {
    if (!active.current) return;
    active.current = 0;
    clip.current?.abort();
    clip.current = null;
    play(false);
    void output.stop().catch(() => {});
  }, []);
  const sequence = useRef(0);
  async function listen(confirmation = false) {
    if (active.current) return stop();
    const choice = p.confirmation ?? 'valluvar';
    if (!selected && !pcVoice && (!confirmation || choice === 'device')) return;
    const id = ++sequence.current;
    active.current = id;
    play(true);
    report(false);
    function finish(failed = false) {
      if (active.current !== id) return;
      active.current = 0;
      play(false);
      report(failed);
    }
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (active.current !== id) return;
      if (!confirmation && pcVoice) {
        const controller = new AbortController();
        clip.current = controller;
        const played = await neuralReplay(sample, pcVoice, p.rate, controller.signal);
        if (clip.current === controller) clip.current = null;
        if (active.current !== id) return;
        if (played || !selected) return finish(!played);
      }
      if (confirmation && choice !== 'device') {
        const controller = new AbortController();
        clip.current = controller;
        const played = await playTamilReview(p.rate, controller.signal, choice);
        if (clip.current === controller) clip.current = null;
        finish(!played);
      } else if (selected) {
        output.speak(
          confirmation ? t('voice.transcriptReady', { lng: 'ta' }) : sample,
          selected,
          p.rate,
          () => finish(),
          () => finish(true),
        );
      }
    } catch {
      finish(true);
    }
  }
  useEffect(() => stop, [stop, focused, p]);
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
      if (state === 'active') void refresh();
      else stop();
    });
    return () => subscription.remove();
  }, [stop]);
  const choices = voices.filter((v) => v.language.toLowerCase().startsWith(p.output));
  return (
    <GlassSurface style={{ gap: 12, padding: 16 }}>
      <AppText variant="sectionHeading">{t('voice.modalTitle')}</AppText>
      <AppText>{t('voice.input')}</AppText>
      <Options
        input
        items={['ta', 'en'] as const}
        value={p.input}
        select={(input) => persist({ input })}
      />
      <AppText>{t('voice.output')}</AppText>
      <Switch
        accessibilityLabel={t('voice.output')}
        value={p.enabled}
        onValueChange={(enabled) => persist({ enabled })}
      />
      {p.enabled && (
        <>
          <Options
            items={['en', 'ta'] as const}
            value={p.output}
            select={(language) => persist({ output: language })}
          />
          {choices.length ? (
            choices.map((v) => (
              <AppButton
                key={v.identifier}
                title={
                  v.name +
                  ' · ' +
                  v.language +
                  (v.quality === 'Enhanced' ? ' · ' + t('voice.enhanced') : '')
                }
                accessibilityState={{ selected: selected?.identifier === v.identifier }}
                variant={selected?.identifier === v.identifier ? 'primary' : 'secondary'}
                onPress={() => persist({ [p.output]: v.identifier })}
              />
            ))
          ) : (
            <AppText>{t('voice.missing')}</AppText>
          )}
          <AppText>{t('voice.rate')}</AppText>
          <Options
            items={['0.75', '0.9', '1', '1.25']}
            value={String(p.rate)}
            select={(v) => persist({ rate: Number(v) })}
          />
          {(selected || pcVoice) && (
            <AppButton
              title={t(playing ? 'voice.stop' : 'voice.sample')}
              onPress={() => void listen()}
            />
          )}
          {preview && p.output === 'en' && (
            <>
              <AppText>{t('voice.englishReplay')}</AppText>
              <Switch
                accessibilityLabel={t('voice.englishReplay')}
                value={!!p.englishReplay}
                onValueChange={(englishReplay) => persist({ englishReplay })}
              />
            </>
          )}
          {p.output === 'ta' && (
            <>
              <AppText>{t('voice.confirmation')}</AppText>
              <Options
                items={['valluvar', 'hema', 'device'] as const}
                value={p.confirmation ?? 'valluvar'}
                select={(confirmation) => persist({ confirmation })}
              />
              {preview && p.confirmation !== 'device' && (
                <>
                  <AppText>{t('voice.pcReplay')}</AppText>
                  <Switch
                    accessibilityLabel={t('voice.pcReplay')}
                    value={!!p.neuralReplay}
                    onValueChange={(neuralReplay) => persist({ neuralReplay })}
                  />
                </>
              )}
              <AppButton
                disabled={!selected && p.confirmation === 'device'}
                title={t(playing ? 'voice.stop' : 'voice.previewConfirmation')}
                onPress={() => void listen(true)}
              />
            </>
          )}
          {error && <AppText tone="error">{t('voice.playbackFailed')}</AppText>}
        </>
      )}
      <AppText>{t('voice.mic') + ' · ' + t('voice.' + status)}</AppText>
      <AppButton title={t('voice.refresh')} onPress={() => void refresh()} />
      {failed && <AppText tone="error">{t('voice.storage')}</AppText>}
    </GlassSurface>
  );
}
