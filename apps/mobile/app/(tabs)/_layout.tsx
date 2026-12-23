import { glass } from '@/theme/glass';
import { FrostedLayer } from '@/components/ui/GlassSurface';
import { useEffect, useLayoutEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Tabs } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { selectionAsync } from 'expo-haptics';
import { Bell, CircleCheck, FileText, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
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
  color,
}: {
  tab: Tab;
  title: string;
  fontSize: number;
  color: string;
}) {
  const Icon = tab.icon;
  const typography = useTextStyle('navigation', title);
  return (
    <>
      <View style={styles.icon}>
        <Icon size={22} color={color} strokeWidth={1.8} />
      </View>
      <Text
        style={[typography, styles.label, { fontSize, color }]}
        numberOfLines={1}
        maxFontSizeMultiplier={1.5}
        adjustsFontSizeToFit
      >
        {title}
      </Text>
    </>
  );
}

function FloatingBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation();
  const bottom = Math.max(8, useTabInset(insets.bottom));
  const side = 12 + Math.max(insets.left, insets.right);
  const { width, fontScale, scale } = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(0);
  const maxBarWidth = 648 + 2 * inset;
  const fallbackRowWidth = Math.min(width - 2 * side, maxBarWidth) - 2 * inset;
  const itemWidth = (rowWidth || fallbackRowWidth) / state.routes.length;
  const position = useSharedValue(state.index);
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
    position.value =
      reduce || keyboard
        ? state.index
        : withTiming(state.index, { duration: 275, easing: Easing.inOut(Easing.cubic) });
  }, [state.index, position, reduce, keyboard]);

  // Move the clip and its contents in opposite directions. Both copies of the
  // labels stay aligned, with white ink only where the blue tile covers them.
  const x = useDerivedValue(() => Math.round(position.value * itemWidth * scale) / scale);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const counterSlide = useAnimatedStyle(() => ({ transform: [{ translateX: -x.value }] }));
  const compact =
    !textStyle('navigationActive', t('tabs.reminder'), true).fontFamily &&
    itemWidth - 10 < 110 * fontScale;
  const fontSize = itemWidth - 10 < 76 * fontScale ? 11 : 12;

  if (keyboard) return null;
  const items = state.routes.map((route) => {
    const tab = tabs.find((item) => item.name === route.name)!;
    const title = t('tabs.' + tab.key);
    return {
      route,
      title,
      content: {
        tab,
        fontSize,
        title: compact && tab.key === 'reminder' ? t('tabs.reminderCompact') : title,
      },
    };
  });
  return (
    <View
      style={{
        flexShrink: 0,
        backgroundColor: colors.background,
        paddingBottom: bottom,
        paddingHorizontal: side,
      }}
    >
      <View style={styles.panel}>
        <FrostedLayer kind="panel" radius={22} />
        <View
          role="tablist"
          style={styles.row}
          onLayout={({ nativeEvent }) => {
            const measured = nativeEvent.layout.width;
            if (measured > 0) setRowWidth(measured);
          }}
        >
          {items.map(({ route, title, content }, index) => {
            const focused = index === state.index;
            return (
              <Pressable
                key={route.key}
                role={Platform.OS === 'ios' ? 'button' : 'tab'}
                accessibilityLabel={title}
                aria-selected={focused}
                accessibilityState={{ selected: focused }}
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
                <TabContent {...content} color={colors.textPrimary} />
              </Pressable>
            );
          })}
          <Animated.View
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            testID="tab-highlight"
            style={[styles.tile, { width: itemWidth }, slide]}
          >
            <Animated.View style={[styles.row, { width: itemWidth * items.length }, counterSlide]}>
              {items.map(({ route, content }) => (
                <View key={route.key} style={styles.item}>
                  <TabContent {...content} color={colors.white} />
                </View>
              ))}
            </Animated.View>
            <View style={styles.rim} />
          </Animated.View>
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
    width: '100%',
    maxWidth: 660,
    alignSelf: 'center',
    padding: inset - 1,
    borderColor: glass.edge,
    borderTopColor: glass.rim,
    borderWidth: 1,
    borderRadius: 23,
    ...Platform.select({
      // A shape shadow avoids deriving the shadow from translucent child pixels.
      ios: { boxShadow: '0px 3px 10px ' + glass.tabShadow },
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
    overflow: 'hidden',
    backgroundColor: colors.primaryPressed,
  },
  rim: {
    ...StyleSheet.absoluteFill,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primaryPressed,
    borderTopColor: glass.buttonRim,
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
  icon: { width: 22, height: 22, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  label: { textAlign: 'center', maxWidth: '100%', marginTop: 2, lineHeight: 18 },
});
