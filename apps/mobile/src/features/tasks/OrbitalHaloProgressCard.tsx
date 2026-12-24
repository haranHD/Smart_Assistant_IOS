import { memo, useEffect, useId, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useIsFocused } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, ListChecks } from 'lucide-react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { AppText } from '@/components/ui';
import { useTextStyle } from '@/theme/fonts';
import { lightColors as ink } from '@/theme/colors';
import { orbits, orbitPoint, percentOf, taskProgress, type Orbit } from './halo';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const Counter = Animated.createAnimatedComponent(TextInput);
const box = 140;
const radius = 43;
const length = 2 * Math.PI * radius;
const ease = Easing.inOut(Easing.cubic);

function useMotion() {
  const focused = useIsFocused();
  const initial = useReducedMotion();
  const [reduced, setReduced] = useState(initial);
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const app = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      app.remove();
      motion.remove();
    };
  }, []);
  return focused && active && !reduced;
}

function Particle({
  orbit,
  size,
  moving,
  done,
}: {
  orbit: Orbit;
  size: number;
  moving: boolean;
  done: boolean;
}) {
  const phase = useSharedValue<number>(orbit.start);
  const wasRunning = useRef(false);
  useEffect(() => {
    const settling = wasRunning.current && done;
    wasRunning.current = moving && !done;
    if (!moving || (done && !settling)) return;
    const from = phase.get() % 1;
    phase.set(from);
    if (done) {
      // Ease out from the current angular speed rather than jumping to a fixed resting point.
      phase.set(
        withTiming(from + (orbit.direction * 450) / orbit.period, {
          duration: 900,
          easing: Easing.out(Easing.quad),
        }),
      );
    } else {
      phase.set(
        withRepeat(
          withTiming(from + orbit.direction, { duration: orbit.period, easing: Easing.linear }),
          -1,
        ),
      );
    }
    return () => cancelAnimation(phase);
  }, [moving, done, phase, orbit]);
  const position = useAnimatedStyle(() => {
    const { x, y } = orbitPoint(orbit, phase.get());
    return { transform: [{ translateX: (x * size) / box }, { translateY: (y * size) / box }] };
  });
  const color = done ? ink.success : ink.primary;
  return (
    <Animated.View
      style={[styles.particle, position, { opacity: orbit.direction === 1 ? 1 : 0.68 }]}
    >
      <View style={[styles.light, { backgroundColor: color, opacity: 0.1 }]} />
      <View
        style={[styles.light, { width: 10, height: 10, backgroundColor: color, opacity: 0.24 }]}
      />
      <View
        style={{ width: orbit.dot, height: orbit.dot, borderRadius: 4, backgroundColor: color }}
      />
    </Animated.View>
  );
}

function Arc({
  progress,
  glow = false,
  mint,
}: {
  progress: SharedValue<number>;
  glow?: boolean;
  mint?: SharedValue<number>;
}) {
  const props = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - progress.get()),
    opacity: progress.get() <= 0 ? 0 : mint ? mint.get() : glow ? 0.16 : 1,
  }));
  return (
    <AnimatedCircle
      cx={70}
      cy={70}
      r={radius}
      transform="rotate(-90 70 70)"
      fill="none"
      stroke={mint ? ink.success : ink.primary}
      strokeWidth={glow ? 10 : 5}
      strokeLinecap="round"
      strokeDasharray={[length, length]}
      animatedProps={props}
    />
  );
}

type Counts = { total: number; completed: number };
export const OrbitalHaloProgressCard = memo(function OrbitalHaloProgressCard({
  total,
  completed,
}: Counts) {
  const { t } = useTranslation();
  const { width, height, fontScale } = useWindowDimensions();
  const id = 'halo' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const { count, finished, remaining, fraction, state, percent } = taskProgress(total, completed);
  const empty = state === 'empty',
    done = state === 'done';
  const motion = useMotion();
  const moving = motion && !empty;
  const contentWidth = Math.min(width - 32, 648);
  const stackMain = contentWidth / fontScale < 260;
  const compact = width <= 480 && height < 900;
  const size = Math.min(
    compact ? 112 : 138,
    Math.max(96, contentWidth * 0.34),
    Math.max(88, contentWidth - 180),
  );
  const stacked = contentWidth / fontScale < 290;
  const fontSize = contentWidth < 330 ? 34 : contentWidth < 360 ? 36 : 42;
  const numberStyle = useTextStyle('progress', '0%');
  const progress = useSharedValue(fraction);
  const breath = useSharedValue(0);
  const finish = useSharedValue(done ? 1 : 0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    progress.set(motion ? withTiming(fraction, { duration: 850, easing: ease }) : fraction);
    return () => cancelAnimation(progress);
  }, [fraction, motion, progress]);

  useEffect(() => {
    if (moving && !done) {
      breath.set(
        withRepeat(withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }), -1, true),
      );
    } else breath.set(0);
    return () => cancelAnimation(breath);
  }, [moving, done, breath]);

  useEffect(() => {
    const target = done ? 1 : 0;
    const entering = done && finish.get() < 1;
    finish.set(motion ? withTiming(target, { duration: done ? 850 : 350, easing: ease }) : target);
    pulse.set(
      motion && entering
        ? withSequence(
            withTiming(0, { duration: 500 }),
            withTiming(1, { duration: 320 }),
            withTiming(0, { duration: 460 }),
          )
        : 0,
    );
    return () => {
      cancelAnimation(finish);
      cancelAnimation(pulse);
    };
  }, [motion, done, finish, pulse]);

  const counter = useAnimatedProps(() => {
    const text = percentOf(progress.get()) + '%';
    return { text, defaultValue: text };
  });
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.1 + 0.1 * breath.get() + 0.2 * pulse.get(),
    transform: [{ scale: 1 + 0.08 * breath.get() + 0.24 * pulse.get() }],
  }));
  const checklist = useAnimatedStyle(() => ({ opacity: 1 - finish.get() }));
  const checked = useAnimatedStyle(() => ({
    opacity: finish.get(),
    transform: [{ scale: 0.7 + finish.get() * 0.3 + pulse.get() * 0.14 }],
  }));
  const dot = useAnimatedStyle(() => ({
    opacity: 0.15 + 0.22 * breath.get(),
    transform: [{ scale: 1.4 + 0.5 * breath.get() + pulse.get() }],
  }));

  const title = t('screens.todo.progressTitle');
  const summary = done
    ? t('screens.todo.done')
    : t('screens.todo.progress', { count, completed: finished });
  const status = t('screens.todo.' + (empty ? 'emptyTitle' : done ? 'praise' : state));
  const left = t('screens.todo.remaining', { count: remaining });
  const tint = done ? ink.successText : empty ? ink.muted : ink.primaryPressed;
  return (
    <View
      style={[styles.card, compact && styles.compactCard]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={[title, summary, status, left].join('. ')}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
      >
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={id + 'bg'} x1="0%" y1="0%" x2="100%" y2="65%">
              <Stop offset="0" stopColor={ink.surface} />
              <Stop offset="1" stopColor={ink.surfaceSecondary} stopOpacity={0.35} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={'url(#' + id + 'bg)'} />
        </Svg>
      </View>
      <View style={[styles.main, stackMain && styles.mainStacked]}>
        <View style={[styles.copy, stackMain && styles.copyCentered]}>
          <AppText variant="taskTitle" style={styles.title}>
            {title}
          </AppText>
          <Counter
            editable={false}
            accessible={false}
            pointerEvents="none"
            caretHidden
            underlineColorAndroid="transparent"
            maxFontSizeMultiplier={1.1}
            animatedProps={counter}
            style={[
              numberStyle,
              styles.counter,
              { fontSize, height: fontSize * 1.36, lineHeight: Math.round(fontSize * 1.2) },
            ]}
          />
          <AppText variant="metadata" style={{ color: done ? ink.successText : ink.muted }}>
            {summary}
          </AppText>
        </View>
        <View
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.orb, { width: size, height: size, opacity: empty ? 0.57 : 1 }]}
        >
          <Svg width={size} height={size} viewBox="0 0 140 140" style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id={id + 'light'} cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0" stopColor={ink.track} stopOpacity={1} />
                <Stop offset="0.56" stopColor={ink.accent} stopOpacity={0.12} />
                <Stop offset="1" stopColor={ink.accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={70} cy={70} r={70} fill={'url(#' + id + 'light)'} />
            {orbits.map((o) => (
              <Ellipse
                key={o.angle}
                cx={70}
                cy={70}
                rx={o.rx}
                ry={o.ry}
                transform={'rotate(' + o.angle + ' 70 70)'}
                stroke={ink.accent}
                strokeWidth={1}
                strokeOpacity={o.direction === 1 ? 0.55 : 0.32}
                fill="none"
              />
            ))}
            <Circle cx={70} cy={70} r={radius} stroke={ink.track} strokeWidth={5} fill="none" />
            <Arc progress={progress} glow />
            <Arc progress={progress} />
            <Arc progress={progress} mint={finish} />
            <Circle
              cx={70}
              cy={70}
              r={25}
              fill={ink.surface}
              stroke={ink.accent}
              strokeOpacity={0.27}
            />
          </Svg>
          <Animated.View
            style={[
              styles.core,
              { width: size * 0.36, height: size * 0.36, backgroundColor: tint },
              glowStyle,
            ]}
          />
          <Animated.View style={[styles.icon, checklist]}>
            <ListChecks color={ink.primaryPressed} size={size * 0.2} strokeWidth={1.8} />
          </Animated.View>
          <Animated.View style={[styles.icon, checked]}>
            <Check color={ink.successText} size={size * 0.22} strokeWidth={2.4} />
          </Animated.View>
          {orbits.map((orbit) => (
            <Particle key={orbit.angle} orbit={orbit} size={size} moving={moving} done={done} />
          ))}
        </View>
      </View>
      <View style={[styles.footer, compact && styles.compactFooter, stacked && styles.stack]}>
        <View style={styles.status}>
          <View style={styles.indicator}>
            <Animated.View style={[styles.dot, { backgroundColor: tint }, dot]} />
            <View style={[styles.dot, { backgroundColor: tint }]} />
          </View>
          <AppText variant="metadata" style={{ color: tint, flexShrink: 1 }}>
            {status}
          </AppText>
        </View>
        <AppText variant="metadata" style={styles.remaining}>
          {left}
        </AppText>
      </View>
    </View>
  );
});
const styles = StyleSheet.create({
  card: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: ink.surface,
    borderWidth: 1,
    borderColor: ink.border,
  },
  compactCard: { paddingVertical: 12 },
  compactFooter: { marginTop: 8, paddingTop: 8 },
  main: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mainStacked: { flexDirection: 'column', alignItems: 'center', gap: 12 },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  copyCentered: { alignItems: 'center' },
  title: { color: ink.textPrimary },
  counter: {
    padding: 0,
    margin: 0,
    borderWidth: 0,
    backgroundColor: 'transparent',
    color: ink.primary,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1.5,
    includeFontPadding: false,
  },
  orb: { alignItems: 'center', justifyContent: 'center', marginVertical: -7 },
  core: { position: 'absolute', borderRadius: 70 },
  icon: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  particle: {
    position: 'absolute',
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  light: { position: 'absolute', width: 18, height: 18, borderRadius: 10 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ink.border,
    marginTop: 12,
    paddingTop: 11,
  },
  stack: { flexDirection: 'column', alignItems: 'stretch', gap: 4 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  indicator: { width: 10, height: 10, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 3 },
  remaining: { color: ink.muted, textAlign: 'right', flexShrink: 1 },
});
