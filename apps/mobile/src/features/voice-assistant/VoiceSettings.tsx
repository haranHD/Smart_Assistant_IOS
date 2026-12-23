import { lightColors as colors, switchTrack } from '@/theme/colors';
import { PermissionSettings } from '../lifecycle/States';
import { usePagePopup } from '@/components/ui/SavePopup';
import { preview } from '@/config/preview';
import { Group, Row } from '../settings/components';
import { ChevronDown, ChevronUp, Mic, RefreshCw, Volume2 } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router';
import { AppState, View, Platform, Switch, Pressable, StyleSheet } from 'react-native';
import { getRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components/ui';
import { output, savePrefs, useVoicePrefs } from './services';
import { selectVoice, type Voice } from './logic';
import { playTamilReview } from './tamilReview';
import { neuralReplay, paired } from './previewSpeech';
import { playBulbul, usesBulbul } from './bulbul';
import { samples } from './responses';
function ChoiceRow<T extends string>({
  label,
  items,
  value,
  select,
  describe,
}: {
  label: string;
  items: readonly T[];
  value: T;
  select: (key: T) => void;
  describe: (key: T) => string;
}) {
  const [open, setOpen] = useState(false);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityValue={{ text: describe(value) }}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 15,
          paddingVertical: 12,
          minHeight: 52,
          backgroundColor: pressed ? colors.surfaceSecondary : 'transparent',
        })}
      >
        <View style={{ flex: 1, gap: 3 }}>
          <AppText>{label}</AppText>
          <AppText variant="description" tone="accent">
            {describe(value)}
          </AppText>
        </View>
        <Chevron size={18} color={colors.textSecondary} />
      </Pressable>
      {open && (
        <View style={{ backgroundColor: colors.surfaceSecondary }}>
          {items.map((key) => (
            <Row
              key={key}
              label={describe(key)}
              selected={key === value}
              onPress={() => {
                setOpen(false);
                if (key !== value) select(key);
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function Toggle({
  label,
  value,
  change,
  main = false,
}: {
  label: string;
  value: boolean;
  change: (on: boolean) => void;
  main?: boolean;
}) {
  return (
    <Row label={label} icon={main ? Volume2 : undefined}>
      <Switch
        trackColor={switchTrack}
        accessibilityLabel={label}
        value={value}
        onValueChange={change}
      />
    </Row>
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
  const [fallback, setFallback] = useState(false);
  const cloud = usesBulbul(p);
  const sample = cloud ? samples[p.output] : t('voice.sampleText', { lng: p.output });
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
    if (!selected && !pcVoice && (confirmation ? choice === 'device' : !cloud)) return;
    const id = ++sequence.current;
    active.current = id;
    play(true);
    report(false);
    setFallback(false);
    function finish(failed = false) {
      if (active.current !== id) return;
      active.current = 0;
      play(false);
      report(failed);
    }
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (active.current !== id) return;
      if (!confirmation && cloud) {
        const controller = new AbortController();
        clip.current = controller;
        const played = await playBulbul(sample, p, controller.signal);
        if (active.current !== id) return;
        clip.current = null;
        if (played || !selected) return finish(!played);
        setFallback(true);
      }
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
  const text = (key: string) => t('voice.' + key);
  const deviceName = (id: string) => {
    const voice = choices.find((v) => v.identifier === id);
    return voice
      ? voice.name +
          ' · ' +
          voice.language +
          (voice.quality === 'Enhanced' ? ' · ' + text('enhanced') : '')
      : text('device');
  };
  return (
    <>
      <Group label={text('input')}>
        {(['ta', 'en'] as const).map((input) => (
          <Row
            key={input}
            label={text(input === 'ta' ? 'tanglish' : input)}
            selected={p.input === input}
            onPress={() => persist({ input })}
          />
        ))}
      </Group>
      <Group>
        <Toggle
          main
          label={text('output')}
          value={p.enabled}
          change={(enabled) => persist({ enabled })}
        />
        {p.enabled && (
          <ChoiceRow
            label={text('responseLanguage')}
            items={['en', 'ta'] as const}
            value={p.output}
            describe={text}
            select={(language) => persist({ output: language })}
          />
        )}
        {p.enabled && !preview && (
          <ChoiceRow
            label={text('engine')}
            items={['local', 'simran', 'narrator'] as const}
            value={p.bulbul ?? 'local'}
            describe={text}
            select={(bulbul) => persist({ bulbul })}
          />
        )}
        {p.enabled && cloud && (
          <AppText tone="secondary" variant="description" style={styles.note}>
            {text('cloudInfo')}
          </AppText>
        )}
        {p.enabled &&
          (choices.length ? (
            <ChoiceRow
              label={text('device')}
              value={selected?.identifier ?? choices[0]!.identifier}
              items={choices.map((v) => v.identifier)}
              describe={deviceName}
              select={(id) => persist({ [p.output]: id })}
            />
          ) : (
            <AppText tone="secondary" variant="description" style={styles.note}>
              {text('missing')}
            </AppText>
          ))}
        {p.enabled && !preview && (
          <Toggle
            label={text('announce')}
            value={!!p.announce}
            change={(announce) => persist({ announce })}
          />
        )}
        {p.enabled && preview && p.output === 'en' && (
          <Toggle
            label={text('englishReplay')}
            value={!!p.englishReplay}
            change={(englishReplay) => persist({ englishReplay })}
          />
        )}
      </Group>
      {p.enabled && (
        <>
          <Group label={text('playback')}>
            <View style={{ padding: 15, gap: 12 }}>
              <AppText>{text('rate')}</AppText>
              <View style={styles.rates}>
                {[0.75, 0.9, 1, 1.25].map((rate) => (
                  <Pressable
                    key={rate}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: p.rate === rate }}
                    accessibilityLabel={text('rate') + ' ' + rate + '×'}
                    onPress={() => persist({ rate })}
                    style={({ pressed }) => [
                      styles.speed,
                      {
                        backgroundColor:
                          p.rate === rate ? colors.primary : pressed ? colors.track : 'transparent',
                      },
                    ]}
                  >
                    <AppText
                      variant="metadata"
                      style={{ color: p.rate === rate ? colors.white : colors.textPrimary }}
                    >
                      {rate + '×'}
                    </AppText>
                  </Pressable>
                ))}
              </View>
              {(selected || pcVoice || cloud) && (
                <AppButton
                  title={text(playing ? 'stop' : 'sample')}
                  onPress={() => void listen()}
                />
              )}
            </View>
          </Group>
          {p.output === 'ta' && (
            <Group>
              <ChoiceRow
                label={text('confirmation')}
                items={['valluvar', 'hema', 'device'] as const}
                value={p.confirmation ?? 'valluvar'}
                describe={text}
                select={(confirmation) => persist({ confirmation })}
              />
              {preview && p.confirmation !== 'device' && (
                <Toggle
                  label={text('pcReplay')}
                  value={!!p.neuralReplay}
                  change={(neuralReplay) => persist({ neuralReplay })}
                />
              )}
              <AppButton
                variant="ghost"
                disabled={!selected && p.confirmation === 'device'}
                title={text(playing ? 'stop' : 'previewConfirmation')}
                onPress={() => void listen(true)}
              />
            </Group>
          )}
          {error && <AppText tone="error">{text('playbackFailed')}</AppText>}
          {fallback && !error && cloud && <AppText>{text('fallback')}</AppText>}
        </>
      )}
      <Group>
        <Row
          label={text('mic')}
          icon={Mic}
          value={text(status === 'denied' ? 'micDenied' : status)}
        />
        {status === 'denied' && <PermissionSettings feature="microphone" />}
        <Row label={text('refresh')} icon={RefreshCw} onPress={() => void refresh()} />
      </Group>
      {failed && <AppText tone="error">{text('storage')}</AppText>}
    </>
  );
}
const styles = StyleSheet.create({
  note: { paddingHorizontal: 15, paddingVertical: 12 },
  rates: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.surfaceSecondary,
    borderRadius: 14,
    padding: 3,
    gap: 2,
  },
  speed: {
    flexGrow: 1,
    flexBasis: 52,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    paddingHorizontal: 2,
  },
});
