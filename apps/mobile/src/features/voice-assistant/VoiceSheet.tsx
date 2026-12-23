import { useProtectedVisible } from '../lifecycle/visibility';
import { PermissionSettings } from '../lifecycle/States';
import { preview } from '@/config/preview';
import { neuralReplay, pair, paired, unpair } from './previewSpeech';
import { glass } from '@/theme/glass';
import { useGlass, Reflection } from '@/components/ui/GlassSurface';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Modal,
  View,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { ModalSafeArea } from '@/components/layout/ModalSafeArea';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { Listening, Pulse } from './Listening';
import { limitMs } from './meter';
import { Mic, Square } from 'lucide-react-native';
import {
  RecordingPresets,
  useAudioRecorder,
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { useTranslation } from 'react-i18next';
import { AppText, AppButton, AppTextInput } from '@/components/ui';
import { ScreenColors, spacing, taskColors as c } from '@/theme';
import { ApiClientError, apiClient } from '@/services/api/client';
import { current, useSession } from '@/services/api/session';
import { randomUUID } from 'expo-crypto';
import { commandMode, usableTranscript, label, reply, type Answer } from './commandReply';
import { cleanup, upload, useVoicePrefs, output } from './services';
import { playTamilReview } from './tamilReview';
import { playBulbul, usesBulbul } from './bulbul';
import {
  playbackParts,
  playbackEvents,
  phaseAfterPermission,
  transcriptionError,
  type Phase,
} from './logic';

import { tanglish } from './tanglish';
import { preparedRecording } from './recording';

export function VoiceSheet({
  globalCommand,
  refresh,
  task,
  close,
  apply,
}: {
  globalCommand?: boolean;
  refresh?: () => Promise<void>;
  task?: boolean;
  close: () => void;
  apply: (field: 'title' | 'description', value: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const tr = (key: string) => t('voice.' + key);
  const prefs = useVoicePrefs((s) => s.value);
  const [phase, set] = useState<Phase>('idle');
  const visible = useProtectedVisible();
  const [message, notice] = useState('');
  const [linked, link] = useState(() => !preview || paired());
  const [code, setCode] = useState('');
  const [text, change] = useState('');
  const [saving, setSaving] = useState(false);
  const [answer, setAnswer] = useState<Answer>();
  const requestId = useRef('');
  const sessionId = useRef(current()?.sessionId);
  const valid = () =>
    current()?.sessionId === sessionId.current && useSession.getState().step === 'ready';
  const lang = i18n.language.startsWith('ta') ? 'ta' : 'en';
  const commands = commandMode(globalCommand, preview);
  const submitting = useRef(false);
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const reduced = useReducedMotion();
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(false);
    if (answer?.state !== 'saved' && answer?.state !== 'confirm') return;
    const timer = setTimeout(() => setExpired(true), 120000);
    return () => clearTimeout(timer);
  }, [answer]);
  const focused = useIsFocused();
  const review = useRef<AbortController | null>(null);
  const session = useRef({
    started: 0,
    generation: 0,
    recording: null as ReturnType<typeof preparedRecording> | null,
    locked: false,
    request: new AbortController(),
  }).current;
  const cancel = useCallback(async () => {
    session.generation++;
    session.request.abort();
    review.current?.abort();
    // A stalled speech engine must not keep the microphone open.
    void output.stop().catch(() => {});
    const recording = session.recording;
    session.recording = null;
    if (recording) await recording.discard();
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
  }, [session]);
  const dismiss = useCallback(() => {
    set('cancelled');
    void cancel().finally(close);
  }, [cancel, close]);
  useEffect(() => {
    if (!commands) return;
    return useSession.subscribe((state) => {
      if (state.step !== 'ready' || state.current?.sessionId !== sessionId.current) dismiss();
    });
  }, [commands, dismiss]);
  useEffect(() => {
    if (!focused) {
      dismiss();
      return;
    }
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') dismiss();
      else if (s === 'inactive' && review.current) {
        session.generation++;
        review.current.abort();
        review.current = null;
        set('ready');
      }
    });
    return () => sub.remove();
  }, [dismiss, focused, session]);
  useEffect(
    () => () => {
      void cancel();
    },
    [cancel],
  );
  async function start() {
    if (!linked || session.locked || session.recording || submitting.current) return;
    session.locked = true;
    const id = ++session.generation;
    setAnswer(undefined);
    if (commands) change('');
    notice('');
    set('permission');
    try {
      await output.stop();
      if (id !== session.generation) return;
      let permission = Platform.OS === 'ios' ? await getRecordingPermissionsAsync() : undefined;
      if (id !== session.generation) return;
      if (!permission || (!permission.granted && permission.canAskAgain))
        permission = await requestRecordingPermissionsAsync();
      const next = phaseAfterPermission(permission.granted, id !== session.generation);
      if (next === 'cancelled') return;
      if (next === 'error') {
        notice('denied');
        set('error');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      if (id !== session.generation) return;
      await recorder.prepareToRecordAsync();
      const recording = preparedRecording(recorder, Platform.OS === 'web', cleanup);
      if (id !== session.generation) {
        if (Platform.OS === 'web') {
          // Expo Audio 58 only releases tracks and metering in its stop listener.
          // MediaRecorder.stop() emits no event before the first start.
          const prepared = (recorder as unknown as { mediaRecorder?: MediaRecorder }).mediaRecorder;
          if (prepared?.state === 'inactive') {
            prepared.stream.getTracks().forEach((track) => track.stop());
            prepared.dispatchEvent(new Event('stop'));
          }
        } else {
          await recording.discard();
        }
        return;
      }
      session.recording = recording;
      recorder.record();
      session.started = Date.now();
      set('recording');
    } catch (error) {
      if (id === session.generation) {
        await cancel();
        notice(
          (error as { name?: string })?.name === 'NotAllowedError' ? 'denied' : 'recordFailed',
        );
        set('error');
      }
    } finally {
      session.locked = false;
    }
  }
  async function runCommand(action: 'run' | 'confirm' | 'undo', input?: string) {
    if (!commands || !valid() || submitting.current) return;
    if (action === 'undo' && phase === 'speaking') {
      session.generation++;
      review.current?.abort();
      void output.stop().catch(() => {});
      set('ready');
    }
    const generation = session.generation;
    const controller = session.request;
    if (controller.signal.aborted) return;
    submitting.current = true;
    setSaving(true);
    try {
      if (action === 'run') requestId.current = randomUUID();
      const body = {
        action,
        requestId: requestId.current,
        ...(action === 'run'
          ? {
              text: input,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
            }
          : {}),
      };
      const res = await apiClient.post<{ data: Answer }>('/api/v1/voice/command', body, {
        signal: controller.signal,
        timeout: 15000,
      });
      if (!valid() || generation !== session.generation || controller.signal.aborted) return;
      const result = res.data.data;
      setAnswer(result);
      set('ready');
      if (['saved', 'deleted', 'undone', 'updated'].includes(result.state))
        void refresh?.().catch(() => {});
      if (prefs.enabled) void speak(reply(result, prefs.output), false, true);
    } catch {
      if (valid() && generation === session.generation && !controller.signal.aborted) {
        setAnswer({ state: 'clarify', reason: 'failed', intent: 'UNKNOWN_INTENT' });
        set('error');
      }
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  async function finish() {
    const recording = session.recording;
    if (!recording || session.locked) return;
    session.recording = null;
    session.locked = true;
    const id = session.generation;
    session.request = new AbortController();
    set('processing');
    try {
      const response = await recording.finish(async (uri) => {
        if (id !== session.generation) return;
        await setAudioModeAsync({ allowsRecording: false });
        if (id !== session.generation) return;
        return upload(uri, prefs.input, session.request.signal);
      });
      if (response && id === session.generation) {
        if (commands) {
          change(response.text);
          if (!usableTranscript(response.text, response.languageProbability)) {
            setAnswer({ state: 'clarify', intent: 'UNKNOWN_INTENT' });
            set('ready');
            if (prefs.enabled) void speak(label('unclear', prefs.output), false, true);
          } else await runCommand('run', response.text);
          return;
        }
        const transcript = prefs.input === 'ta' ? tanglish(response.text) : response.text;
        change(transcript);
        set('ready');
        if (prefs.enabled) {
          void speak(t('voice.transcriptReady', { lng: prefs.output }), true);
        }
      }
    } catch (e) {
      if (id === session.generation) {
        if (preview && !paired()) link(false);
        notice(
          e instanceof ApiClientError ? transcriptionError(e.code, e.statusCode) : 'recordFailed',
        );
        set('error');
      }
    } finally {
      session.locked = false;
    }
  }
  useEffect(() => {
    if (phase !== 'recording') return;
    const timer = setTimeout(() => void finish(), limitMs);
    return () => clearTimeout(timer);
  }, [phase]);
  const interrupt = useCallback(() => {
    if (!session.recording) return;
    void cancel();
    notice('recordFailed');
    set('error');
  }, [cancel, session]);
  async function speak(utterance = text, confirmation = false, contextual = false) {
    const id = ++session.generation;
    set('speaking');
    notice('');
    const events = playbackEvents(() => id === session.generation, set);
    function fail(reason: 'missing' | 'voiceLookupFailed' | 'playbackFailed') {
      if (id !== session.generation) return;
      if (confirmation) {
        events.done();
        return;
      }
      notice(reason);
      events.failed();
    }
    try {
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    } catch {
      fail('playbackFailed');
      return;
    }
    if (id !== session.generation) return;
    if (usesBulbul(prefs)) {
      const controller = new AbortController();
      review.current = controller;
      const played = await playBulbul(utterance, prefs, controller.signal);
      if (review.current === controller) review.current = null;
      if (id !== session.generation) return;
      if (played) return events.done();
    }
    const choice = prefs.confirmation ?? 'valluvar';
    const replay =
      (!confirmation || contextual) &&
      preview &&
      prefs.neuralReplay &&
      /[\u0B80-\u0BFF]/.test(utterance);
    if (
      preview &&
      prefs.output === 'en' &&
      prefs.englishReplay &&
      !/[\u0B80-\u0BFF]/.test(utterance)
    ) {
      const controller = new AbortController();
      review.current = controller;
      const played = await neuralReplay(utterance, 'ljspeech', prefs.rate, controller.signal).catch(
        () => false,
      );
      if (review.current === controller) review.current = null;
      if (id !== session.generation) return;
      if (played) return events.done();
    }
    if (((confirmation && !contextual) || replay) && prefs.output === 'ta' && choice !== 'device') {
      const controller = new AbortController();
      review.current = controller;
      const played =
        confirmation && !contextual
          ? await playTamilReview(prefs.rate, controller.signal, choice)
          : await neuralReplay(utterance, choice, prefs.rate, controller.signal).catch(() => false);
      if (review.current === controller) review.current = null;
      if (id !== session.generation) return;
      if (played) {
        events.done();
        return;
      }
    }
    const voices = await output.voices().catch(() => null);
    if (id !== session.generation) return;
    const parts = playbackParts(voices ?? [], prefs, utterance);
    if (!parts.length && confirmation && prefs.output === 'ta') {
      const controller = new AbortController();
      review.current = controller;
      await playTamilReview(prefs.rate, controller.signal, choice);
      if (review.current === controller) review.current = null;
      events.done();
      return;
    }
    if (!parts.length) {
      fail(voices ? 'missing' : 'voiceLookupFailed');
      return;
    }
    let index = 0;
    function next() {
      if (id !== session.generation) return;
      const part = parts[index++];
      if (!part) return events.done();
      try {
        output.speak(part.text, part.voice, prefs.rate, next, () => fail('playbackFailed'));
      } catch {
        fail('playbackFailed');
      }
    }
    next();
  }
  const recording = phase === 'recording';
  const surface = useGlass();
  const busy = saving || phase === 'permission' || phase === 'processing';
  const speaking = phase === 'speaking';
  const available = !busy && !recording && !speaking;
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={dismiss}
    >
      <ModalSafeArea>
        <ScreenColors.Provider value={c}>
          <SafeAreaView
            edges={['top', 'left', 'right']}
            style={{ flex: 1, backgroundColor: glass.scrim }}
          >
            <KeyboardAvoidingView
              style={{ flex: 1, justifyContent: 'flex-end' }}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <SafeAreaView
                edges={['bottom']}
                style={{
                  maxHeight: '92%',
                  backgroundColor: surface.sheet,
                  overflow: 'hidden',
                  borderTopWidth: 1,
                  borderTopColor: glass.rim,
                  borderTopLeftRadius: 26,
                  borderTopRightRadius: 26,
                }}
              >
                <Reflection />
                <ScrollView
                  keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
                  contentInsetAdjustmentBehavior="never"
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
                >
                  <AppText variant="sectionHeading">{tr('modalTitle')}</AppText>
                  {saving && commands && <AppText>{label('executing', lang)}</AppText>}
                  {answer && !saving && (
                    <View
                      style={{
                        gap: 10,
                        borderRadius: 18,
                        padding: 14,
                        backgroundColor:
                          answer.reason === 'failed'
                            ? c.errorBackground
                            : answer.state === 'clarify' || answer.state === 'confirm'
                              ? c.warningBackground
                              : answer.state === 'results'
                                ? c.settingsTint
                                : c.successBackground,
                      }}
                    >
                      <AppText accessibilityLiveRegion="polite">{reply(answer, lang)}</AppText>
                      {expired && <AppText variant="caption">{label('expired', lang)}</AppText>}
                      {(available || speaking) && !expired && answer.state === 'saved' && (
                        <AppButton
                          variant="secondary"
                          title={label('undo', lang)}
                          onPress={() => void runCommand('undo')}
                        />
                      )}
                      {available && !expired && answer.state === 'confirm' && (
                        <AppButton
                          title={label('remove', lang)}
                          onPress={() => void runCommand('confirm')}
                        />
                      )}
                    </View>
                  )}
                  <AppText variant="caption">
                    {tr('input')} · {tr(prefs.input === 'ta' ? 'tanglish' : prefs.input)}
                  </AppText>
                  {!linked ? (
                    <View style={{ gap: 10 }}>
                      <AppText>{tr('pairHelp')}</AppText>
                      <AppTextInput
                        accessibilityLabel={tr('pairCode')}
                        placeholder={tr('pairCode')}
                        autoCapitalize="none"
                        autoCorrect={false}
                        secureTextEntry
                        value={code}
                        onChangeText={setCode}
                      />
                      <AppButton
                        title={tr('pair')}
                        onPress={() => {
                          void pair(code)
                            .then(() => {
                              link(true);
                              setCode('');
                              notice('');
                            })
                            .catch(() => notice('pairCode'));
                        }}
                      />
                    </View>
                  ) : busy ? (
                    <ActivityIndicator color={c.primary} />
                  ) : (
                    !speaking && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={tr(recording ? 'stop' : 'mic')}
                        onPress={() => void (recording ? finish() : start())}
                        style={({ pressed }) => ({
                          alignSelf: 'center',
                          marginVertical: 12,
                          width: 84,
                          height: 84,
                          borderRadius: 42,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: recording
                            ? c.primaryPressed
                            : pressed
                              ? c.primaryPressed
                              : c.primary,
                        })}
                      >
                        {recording && <Pulse />}
                        {recording ? (
                          <Square color={c.white} fill={c.white} />
                        ) : (
                          <Mic color={c.white} size={32} />
                        )}
                      </Pressable>
                    )
                  )}
                  <AppText accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
                    {saving
                      ? ''
                      : answer && phase === 'ready'
                        ? label(answer.state, lang)
                        : tr(phase)}
                  </AppText>
                  {recording && (
                    <Listening
                      recorder={recorder}
                      started={session.started}
                      interrupt={interrupt}
                    />
                  )}
                  {message !== '' && <AppText tone="error">{tr(message)}</AppText>}
                  {message === 'denied' && <PermissionSettings feature="microphone" />}
                  {preview && linked && available ? (
                    <AppButton
                      variant="ghost"
                      title={tr('unpair')}
                      onPress={() => {
                        unpair();
                        link(false);
                      }}
                    />
                  ) : null}
                  {(!!text || (preview && available)) && (
                    <AppTextInput
                      placeholder={preview ? tr('dictate') : undefined}
                      accessibilityLabel={tr('ready')}
                      multiline
                      editable={available && (!commands || answer?.state === 'clarify')}
                      value={text}
                      onChangeText={change}
                      style={{ minHeight: 100 }}
                    />
                  )}
                  {speaking && (
                    <AppButton
                      title={tr('stop')}
                      onPress={() => {
                        session.generation++;
                        review.current?.abort();
                        void output.stop();
                        set('ready');
                      }}
                    />
                  )}
                  {available && !!text.trim() && (
                    <>
                      {prefs.enabled && (
                        <AppButton
                          variant="secondary"
                          title={tr('speak')}
                          onPress={() => void speak(answer ? reply(answer, prefs.output) : text)}
                        />
                      )}
                      {(!commands || answer?.state === 'clarify') &&
                        (task
                          ? (['description'] as const)
                          : (['title', 'description'] as const)
                        ).map((field) => (
                          <AppButton
                            key={field}
                            title={tr(task ? 'useTask' : field)}
                            onPress={() => {
                              close();
                              apply(field, text);
                            }}
                          />
                        ))}
                    </>
                  )}
                  {available && linked && (!!message || !!text) && (
                    <AppButton
                      variant="secondary"
                      title={tr('retry')}
                      onPress={() => void start()}
                    />
                  )}
                  <AppButton variant="ghost" title={t('planner.cancel')} onPress={dismiss} />
                </ScrollView>
              </SafeAreaView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </ScreenColors.Provider>
      </ModalSafeArea>
    </Modal>
  );
}
