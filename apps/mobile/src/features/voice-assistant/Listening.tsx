import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAudioRecorderState } from 'expo-audio';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { AppText } from '@/components/ui';
import { taskColors as c } from '@/theme';
import { bars, clockLabel, limitMs, meterHeight } from './meter';

export function Pulse() {
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    if (!reduced) progress.value = withRepeat(withTiming(1, { duration: 950 }), -1, true);
    return () => cancelAnimation(progress);
  }, [progress, reduced]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.26 - progress.value * 0.18,
    transform: [{ scale: 1 + progress.value * 0.17 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: 94,
          height: 94,
          borderRadius: 47,
          backgroundColor: c.accent,
        },
        style,
      ]}
    />
  );
}

// Keep metering updates isolated from the transcript, input and modal controls.
export function Listening({
  recorder,
  started,
  interrupt,
}: {
  recorder: Parameters<typeof useAudioRecorderState>[0];
  started: number;
  interrupt: () => void;
}) {
  const { durationMillis, isRecording, metering } = useAudioRecorderState(recorder, 100);
  const [history, setHistory] = useState<number[]>(() => Array(bars).fill(2));
  useEffect(() => {
    if (!isRecording && durationMillis > 0 && Date.now() - started > 300) interrupt();
  }, [isRecording, durationMillis, started, interrupt]);
  useEffect(() => {
    if (isRecording && typeof metering === 'number')
      setHistory((last) => [...last.slice(1), meterHeight(metering)]);
  }, [isRecording, metering, durationMillis]);
  return (
    <View style={{ gap: 6, alignItems: 'center' }}>
      {typeof metering === 'number' && (
        <View
          accessible={false}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            width: '100%',
            maxWidth: 320,
            height: 38,
          }}
        >
          {history.map((height, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                maxWidth: 7,
                borderRadius: 5,
                height,
                backgroundColor: c.accent,
                opacity: 0.32 + (0.68 * i) / (bars - 1),
              }}
            />
          ))}
        </View>
      )}
      <AppText
        style={{
          fontVariant: ['tabular-nums'],
          fontWeight: '600',
          color: durationMillis >= limitMs - 5000 ? c.warningText : c.primaryPressed,
        }}
      >
        {clockLabel(durationMillis)} / {clockLabel(limitMs)}
      </AppText>
    </View>
  );
}
