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
import { Mic, Square } from 'lucide-react-native';
import {
  RecordingPresets,
  useAudioRecorder,
  useAudioRecorderState,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import { useTranslation } from 'react-i18next';
import { AppText, AppButton, AppTextInput } from '@/components/ui';
import { ScreenColors, spacing, taskColors as c } from '@/theme';
import { ApiClientError } from '@/services/api/client';
import { cleanup, upload, useVoicePrefs, output } from './services';
import { playTamilReview } from './tamilReview';
import { selectVoice, playbackEvents, phaseAfterPermission, type Phase } from './logic';

export function VoiceSheet({
  close,
  apply,
}: {
  close: () => void;
  apply: (field: 'title' | 'description', value: string) => void;
}) {
  const { t } = useTranslation();
  const tr = (key: string) => t('voice.' + key);
  const prefs = useVoicePrefs((s) => s.value);
  const [phase, set] = useState<Phase>('idle');
  const [message, notice] = useState('');
  const [text, change] = useState('');
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
  const state = useAudioRecorderState(recorder, 200);
  const focused = useIsFocused();
  const review = useRef<AbortController | null>(null);
  const session = useRef({
    started: 0,
    generation: 0,
    running: false,
    locked: false,
    request: new AbortController(),
  }).current;
  const cancel = useCallback(async () => {
    session.generation++;
    session.request.abort();
    review.current?.abort();
    // A stalled speech engine must not keep the microphone open.
    void output.stop().catch(() => {});
    if (session.running) {
      session.running = false;
      try {
        await recorder.stop();
      } catch {
        // An OS interruption may already have stopped capture.
      } finally {
        cleanup(recorder.uri);
      }
    }
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
  }, [session, recorder]);
  const dismiss = useCallback(() => {
    set('cancelled');
    void cancel().finally(close);
  }, [cancel, close]);
  useEffect(() => {
    if (!focused) {
      dismiss();
      return;
    }
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') dismiss();
    });
    return () => sub.remove();
  }, [dismiss, focused]);
  useEffect(
    () => () => {
      void cancel();
    },
    [cancel],
  );
  async function start() {
    if (session.locked || session.running) return;
    session.locked = true;
    const id = ++session.generation;
    notice('');
    set('permission');
    try {
      await output.stop();
      if (id !== session.generation) return;
      const permission = await requestRecordingPermissionsAsync();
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
          await recorder.stop().catch(() => {
            /* Already released by unmount. */
          });
          cleanup(recorder.uri);
        }
        return;
      }
      recorder.record();
      session.running = true;
      session.started = Date.now();
      set('recording');
    } catch {
      if (id === session.generation) {
        await cancel();
        notice('recordFailed');
        set('error');
      }
    } finally {
      session.locked = false;
    }
  }
  async function finish() {
    if (!session.running || session.locked) return;
    session.running = false;
    session.locked = true;
    const id = session.generation;
    session.request = new AbortController();
    set('processing');
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      if (id !== session.generation) return;
      if (!recorder.uri) throw Error();
      const response = await upload(recorder.uri, 'auto', session.request.signal);
      if (id === session.generation) {
        change(response.text);
        set('ready');
        if (prefs.enabled) void speak(t('voice.transcriptReady', { lng: prefs.output }), true);
      }
    } catch (e) {
      if (id === session.generation) {
        const code = e instanceof ApiClientError ? e.code : '';
        notice(
          ['NO_SPEECH', 'BUSY', 'TOO_LARGE', 'TOO_LONG', 'INVALID_AUDIO', 'TIMEOUT'].includes(code)
            ? code
            : 'unavailable',
        );
        set('error');
      }
    } finally {
      session.locked = false;
      cleanup(recorder.uri);
    }
  }
  useEffect(() => {
    if (phase !== 'recording') return;
    const timer = setTimeout(() => void finish(), 59000);
    return () => clearTimeout(timer);
  }, [phase]);
  useEffect(() => {
    if (
      phase === 'recording' &&
      Date.now() - session.started > 300 &&
      state.durationMillis > 0 &&
      !state.isRecording &&
      session.running
    ) {
      void cancel();
      notice('recordFailed');
      set('error');
    }
  }, [phase, state.durationMillis, state.isRecording, cancel, session]);
  async function speak(utterance = text, confirmation = false) {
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
    if (confirmation && prefs.output === 'ta') {
      const controller = new AbortController();
      review.current = controller;
      const played = await playTamilReview(prefs.rate, controller.signal);
      if (review.current === controller) review.current = null;
      if (id !== session.generation) return;
      if (played) {
        events.done();
        return;
      }
      // If local audio is unavailable, use the same phrase with the device voice.
    }
    let voices;
    try {
      voices = await output.voices();
    } catch {
      fail('voiceLookupFailed');
      return;
    }
    try {
      const voice = selectVoice(voices, prefs, utterance);
      if (id !== session.generation) return;
      if (!voice) {
        fail('missing');
        return;
      }
      output.speak(utterance, voice, prefs.rate, events.done, () => fail('playbackFailed'));
    } catch {
      fail('playbackFailed');
    }
  }
  const recording = phase === 'recording';
  const surface = useGlass();
  const busy = phase === 'permission' || phase === 'processing';
  const speaking = phase === 'speaking';
  const available = !busy && !recording && !speaking;
  return (
    <Modal visible transparent animationType="none" onRequestClose={dismiss}>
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
                  {busy ? (
                    <ActivityIndicator color={c.primary} />
                  ) : (
                    !speaking && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={tr(recording ? 'stop' : 'mic')}
                        onPress={() => void (recording ? finish() : start())}
                        style={({ pressed }) => ({
                          alignSelf: 'center',
                          width: 84,
                          height: 84,
                          borderRadius: 42,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: recording
                            ? c.success
                            : pressed
                              ? c.primaryPressed
                              : c.primary,
                        })}
                      >
                        {recording ? (
                          <Square color="white" fill="white" />
                        ) : (
                          <Mic color="white" size={32} />
                        )}
                      </Pressable>
                    )
                  )}
                  <AppText accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
                    {tr(phase)}
                    {recording ? ' · ' + Math.floor(state.durationMillis / 1000) + ' / 60 s' : ''}
                  </AppText>
                  {recording && typeof state.metering === 'number' && (
                    <View style={{ height: 6, backgroundColor: c.track }}>
                      <View
                        style={{
                          height: 6,
                          backgroundColor: c.success,
                          width: `${Math.max(0, Math.min(100, ((state.metering + 60) * 100) / 60))}%`,
                        }}
                      />
                    </View>
                  )}
                  {message !== '' && <AppText tone="error">{tr(message)}</AppText>}
                  {!!text && (
                    <AppTextInput
                      accessibilityLabel={tr('ready')}
                      multiline
                      editable={available}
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
                          onPress={() => void speak()}
                        />
                      )}
                      {(['title', 'description'] as const).map((field) => (
                        <AppButton
                          key={field}
                          title={tr(field)}
                          onPress={() => {
                            close();
                            apply(field, text);
                          }}
                        />
                      ))}
                    </>
                  )}
                  {available && (!!message || !!text) && (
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
