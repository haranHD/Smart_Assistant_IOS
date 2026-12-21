import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { lightColors, radii } from '@/theme';
import { glass, opaque } from '@/theme/glass';

const ReducedTransparency = createContext(false);
export function GlassProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(Platform.OS === 'ios');
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia) {
      const query = window.matchMedia('(prefers-reduced-transparency: reduce)');
      const update = () => setReduced(query.matches);
      update();
      query.addEventListener?.('change', update);
      return () => query.removeEventListener?.('change', update);
    }
    if (Platform.OS !== 'ios') return;
    let current = true;
    const subscription = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      (value) => {
        current = false;
        setReduced(value);
      },
    );
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (current) setReduced(value);
      })
      .catch(() => undefined);
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);
  return <ReducedTransparency.Provider value={reduced}>{children}</ReducedTransparency.Provider>;
}

export function useGlass() {
  return useContext(ReducedTransparency) ? opaque : glass;
}

// Static, non-interactive light falloff for large surfaces only.
export function Reflection({ strength = 0.48 }: { strength?: number }) {
  const id = 'mist' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (useContext(ReducedTransparency)) return null;
  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="42%" y2="100%">
            <Stop offset="0" stopColor={lightColors.white} stopOpacity={strength} />
            <Stop offset="1" stopColor={lightColors.white} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export function FrostedLayer({ kind, radius }: { kind: 'panel' | 'header'; radius: number }) {
  const surface = useGlass();
  return (
    <View
      pointerEvents="none"
      aria-hidden
      style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
    >
      {surface !== opaque && Platform.OS === 'ios' && (
        <BlurView tint="light" intensity={32} style={StyleSheet.absoluteFill} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: surface[kind] }]} />
      <Reflection strength={0.38} />
    </View>
  );
}

export function GlassSurface({
  style,
  children,
  kind = 'card',
  ...props
}: ViewProps & { kind?: 'card' | 'progress' | 'sheet' }) {
  const surface = useGlass();
  return (
    <View
      {...props}
      style={[
        styles.surface,
        { backgroundColor: surface[kind] },
        surface === opaque && { borderColor: lightColors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    ...Platform.select<ViewStyle>({
      ios: { boxShadow: '0px 3px 12px rgba(37,60,80,0.065)' },
      default: glass.shadow,
    }),
    borderWidth: 1,
    borderColor: glass.edge,
    borderTopColor: glass.rim,
    borderRadius: radii.lg,
  },
});
