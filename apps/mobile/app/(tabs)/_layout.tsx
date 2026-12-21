import { glass } from '@/theme/glass';
import { FrostedLayer } from '@/components/ui/GlassSurface';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutRectangle,
} from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { selectionAsync } from 'expo-haptics';
import { Bell, CircleCheck, FileText, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useTabInset } from '@/theme/tabInset';
import { lightColors as colors } from '@/theme/colors';
import { useTextStyle } from '@/theme/fonts';
import { textStyle } from '@/theme/typography';

const tabs = [
  { name: 'index', key: 'todo', icon: CircleCheck },
  { name: 'repetitive', key: 'repetitive', icon: RefreshCw },
  { name: 'details', key: 'details', icon: FileText },
  { name: 'reminders', key: 'reminder', icon: Bell },
] as const;
type Tab = (typeof tabs)[number];
const inset = 6;

function TabContent({
  tab,
  title,
  fontSize,
  focused,
  position,
  frame,
}: {
  tab: Tab;
  title: string;
  fontSize: number;
  focused: boolean;
  position: SharedValue<number>;
  frame?: LayoutRectangle;
}) {
  const Icon = tab.icon;
  const typography = useTextStyle(focused ? 'navigationActive' : 'navigation', title);
  // Keep the foreground readable as the tile crosses intermediate tabs.
  const coverage = useDerivedValue(() => {
    if (!frame) return focused ? 1 : 0;
    const distance = Math.abs(position.value - frame.x) / frame.width;
    return Math.max(0, Math.min(1, (0.7 - distance) / 0.4));
  });
  const ink = useAnimatedStyle(() => ({
    color: interpolateColor(coverage.value, [0, 1], [colors.textPrimary, colors.white]),
  }));
  const whiteIcon = useAnimatedStyle(() => ({ opacity: coverage.value }));
  return (
    <>
      <View>
        <Icon size={22} color={colors.textPrimary} strokeWidth={1.8} />
        <Animated.View style={[StyleSheet.absoluteFill, whiteIcon]}>
          <Icon size={22} color={colors.white} strokeWidth={1.8} />
        </Animated.View>
      </View>
      <Animated.Text
        style={[typography, styles.label, { fontSize }, ink]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.5}
        adjustsFontSizeToFit
      >
        {title}
      </Animated.Text>
    </>
  );
}

function FloatingBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation();
  const bottom = Math.max(8, useTabInset(insets.bottom));
  const side = 12 + Math.max(insets.left, insets.right);
  const { width, fontScale } = useWindowDimensions();
  const [frames, setFrames] = useState<Record<string, LayoutRectangle>>({});
  const active = state.routes[state.index]!.key;
  const target = frames[active];
  // Seed the initial frame for deep links before native layout measurements arrive.
  const itemWidth = (width - 2 * (side + inset)) / tabs.length;
  const position = useSharedValue(state.index * itemWidth);
  const previous = useRef<{ key: string; frame: LayoutRectangle } | null>(null);
  const [reduce, setReduce] = useState(useReducedMotion());
  const [keyboard, setKeyboard] = useState(Keyboard.isVisible());

  useEffect(() => {
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    const show = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboard(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboard(false),
    );
    return () => {
      motion?.remove();
      show.remove();
      hide.remove();
    };
  }, []);

  useLayoutEffect(() => {
    if (!target) return;
    const last = previous.current;
    // Reanimated retargets from the current presentation value. Snap on layout changes.
    const slide =
      !reduce &&
      !keyboard &&
      last &&
      last.key !== active &&
      Math.abs(last.frame.width - target.width) < 1;
    position.value = slide
      ? withTiming(target.x, { duration: 275, easing: Easing.inOut(Easing.cubic) })
      : target.x;
    previous.current = { key: active, frame: target };
  }, [active, target, position, reduce, keyboard]);
  const translation = useAnimatedStyle(() => ({ transform: [{ translateX: position.value }] }));
  const compact =
    !textStyle('navigationActive', t('tabs.reminder'), true).fontFamily &&
    itemWidth - 10 < 110 * fontScale;
  const fontSize = itemWidth - 10 < 76 * fontScale ? 11 : 12;

  if (keyboard) return null;
  return (
    <View
      style={{ backgroundColor: colors.background, paddingBottom: bottom, paddingHorizontal: side }}
    >
      <View style={styles.panel}>
        <FrostedLayer kind="panel" radius={22} />
        <View role="tablist" style={styles.row}>
          <Animated.View
            pointerEvents="none"
            testID="tab-highlight"
            style={[styles.tile, { width: target?.width ?? itemWidth }, translation]}
          />
          {state.routes.map((route, index) => {
            const tab = tabs.find((item) => item.name === route.name)!;
            const title = t('tabs.' + tab.key);
            const focused = index === state.index;
            return (
              <Pressable
                key={route.key}
                role={Platform.OS === 'ios' ? 'button' : 'tab'}
                accessibilityLabel={title}
                aria-selected={focused}
                accessibilityState={{ selected: focused }}
                onLayout={({ nativeEvent: { layout } }) => {
                  if (layout.width > 0)
                    setFrames((old) => {
                      const prior = old[route.key];
                      return prior?.x === layout.x && prior.width === layout.width
                        ? old
                        : { ...old, [route.key]: layout };
                    });
                }}
                onPress={() => {
                  const event = emitter.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    navigateToTab(route.key);
                    if (Platform.OS !== 'web') void selectionAsync().catch(() => undefined);
                  }
                }}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                style={styles.item}
              >
                <TabContent
                  tab={tab}
                  title={compact && tab.key === 'reminder' ? t('tabs.reminderCompact') : title}
                  fontSize={fontSize}
                  focused={focused}
                  frame={frames[route.key]}
                  position={position}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <FloatingBar {...props} />}>
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: t('tabs.' + tab.key) }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  panel: {
    padding: inset - 1,
    borderColor: glass.edge,
    borderTopColor: glass.rim,
    borderWidth: 1,
    borderRadius: 23,
    ...Platform.select({
      // A shape shadow avoids deriving the shadow from translucent child pixels.
      ios: { boxShadow: '0px 3px 10px rgba(37,60,80,0.12)' },
      default: {
        shadowColor: colors.textPrimary,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
        elevation: 3,
      },
    }),
  },
  row: { flexDirection: 'row' },
  tile: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary,
    borderTopColor: glass.buttonRim,
    backgroundColor: colors.primary,
  },
  item: {
    flex: 1,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 5,
    borderRadius: 16,
  },
  label: { textAlign: 'center', maxWidth: '100%', marginTop: 2, lineHeight: 18 },
});
