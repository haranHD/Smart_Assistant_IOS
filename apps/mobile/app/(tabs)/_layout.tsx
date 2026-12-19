import { useTabInset } from '@/theme/tabInset';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Tabs } from 'expo-router';
import { selectionAsync } from 'expo-haptics';
import { Bell, Circle, File, RefreshCw } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Path } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { slateLight } from '@/theme/colors';
import { textStyle } from '@/theme/typography';

const tabs = [
  { name: 'index', key: 'todo', icon: Circle },
  { name: 'repetitive', key: 'repetitive', icon: RefreshCw },
  { name: 'details', key: 'details', icon: File },
  { name: 'reminders', key: 'reminder', icon: Bell },
] as const;
type Tab = (typeof tabs)[number];
const iconSize = 24;
const labelGap = 5;
const dotSize = 4;
const dotGap = 4;
const labelLineHeight = 18;
const palette = {
  surface: slateLight.surface,
  border: slateLight.border,
  active: slateLight.voiceAction,
  inactive: '#64748B',
};

function TabContent({
  tab,
  title,
  focused,
  fontSize,
}: {
  tab: Tab;
  title: string;
  focused: boolean;
  fontSize: number;
}) {
  const Icon = tab.icon;
  const color = focused ? palette.active : palette.inactive;
  const ink = focused ? palette.surface : color;
  const arrows = tab.key === 'repetitive';
  return (
    <View pointerEvents="none" style={styles.content}>
      <Icon
        size={iconSize}
        color={color}
        strokeWidth={1.8}
        fill={focused && !arrows ? color : 'none'}
      >
        {tab.key === 'todo' && (
          <Path
            d="m7.5 12 3 3 6-6"
            stroke={ink}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
        {tab.key === 'details' && (
          <Path d="M8 12h8M8 16h6" stroke={ink} strokeWidth={1.8} strokeLinecap="round" />
        )}
        {arrows && focused && (
          <Path d="M21 3v5h-5ZM3 21v-5h5Z" fill={color} stroke={color} strokeLinejoin="round" />
        )}
      </Icon>
      <AppText
        variant={focused ? 'navigationActive' : 'navigation'}
        style={[styles.label, { color, fontSize }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {title}
      </AppText>
      <View style={[styles.dot, focused && { backgroundColor: color }]} />
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const { bottom: safeBottom, left, right } = useSafeAreaInsets();
  const bottom = useTabInset(safeBottom);
  const { width, fontScale } = useWindowDimensions();
  const labelStyle = textStyle('navigationActive', t('tabs.reminder'), true);
  // Router buttons have five points of padding per edge.
  const labelWidth = (width - 2 * Math.max(left, right)) / tabs.length - 10;
  const compact = !labelStyle.fontFamily && labelWidth < 110 * fontScale;
  const fontSize = labelWidth < 76 * fontScale ? 11 : 12;
  const labelHeight = Math.ceil(labelLineHeight * fontScale);
  const height =
    bottom + iconSize + labelGap + labelHeight + dotGap + dotSize + 14 + StyleSheet.hairlineWidth;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarIconStyle: styles.hidden,
        tabBarItemStyle: styles.item,
        tabBarStyle: [
          styles.bar,
          {
            height,
            paddingBottom: bottom,
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
          },
        ],
      }}
    >
      {tabs.map((tab) => {
        const title = t('tabs.' + tab.key);
        return (
          <Tabs.Screen
            key={tab.name}
            name={tab.name}
            listeners={({ navigation }) => ({
              tabPress: () => {
                if (Platform.OS !== 'web' && !navigation.isFocused())
                  void selectionAsync().catch(() => undefined);
              },
            })}
            options={{
              title,
              tabBarAccessibilityLabel: title,
              tabBarIcon: () => null,
              tabBarLabel: ({ focused }) => (
                <TabContent
                  focused={focused}
                  title={compact && tab.key === 'reminder' ? t('tabs.reminderCompact') : title}
                  tab={tab}
                  fontSize={fontSize}
                />
              ),
            }}
          />
        );
      })}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    elevation: 0,
    shadowOpacity: 0,
  },
  item: { flex: 1, minWidth: 44, minHeight: 44 },
  hidden: { display: 'none' },
  content: { width: '100%', alignItems: 'center' },
  label: {
    textAlign: 'center',
    maxWidth: '100%',
    marginTop: labelGap,
    lineHeight: labelLineHeight,
  },
  dot: { width: dotSize, height: dotSize, borderRadius: dotSize / 2, marginTop: dotGap },
});
