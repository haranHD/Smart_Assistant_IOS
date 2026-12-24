import { useTextStyle } from '@/theme/fonts';
import { AppText } from '@/components/ui/AppText';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { FrostedLayer, useGlass } from '@/components/ui/GlassSurface';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useTranslation } from 'react-i18next';
import { PlusCircle, Settings, type LucideIcon } from 'lucide-react-native';
import Animated, { useAnimatedStyle, interpolate, type SharedValue } from 'react-native-reanimated';
import { lightColors as colors, spacing } from '@/theme';

export function TaskSymbol({
  name,
  fallback: Icon,
  color = colors.primary,
  size = 22,
}: {
  name: SymbolViewProps['name'];
  fallback: LucideIcon;
  color?: string;
  size?: number;
}) {
  const fallback = <Icon size={size} color={color} strokeWidth={1.8} />;
  return Platform.OS === 'ios' ? (
    <SymbolView name={name} size={size} tintColor={color} fallback={fallback} />
  ) : (
    fallback
  );
}

const barHeight = 48;
export function TaskNavigation({
  offset,
  settings,
}: {
  offset: SharedValue<number>;
  settings: () => void;
}) {
  const { t } = useTranslation();
  const compact = useAnimatedStyle(() => ({
    opacity: interpolate(offset.value, [8, 46], [0, 1], 'clamp'),
  }));
  const settingsPosition = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(offset.value, [0, 46], [spacing.md - 2, 0], 'clamp') }],
  }));
  return (
    <View pointerEvents="box-none" style={styles.nav}>
      <Animated.View
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, compact]}
      >
        <View style={styles.material}>
          <FrostedLayer kind="header" radius={0} />
          <AppText
            variant="taskTitle"
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
            maxFontSizeMultiplier={1.5}
            style={styles.compact}
          >
            {t('app.name')}
          </AppText>
        </View>
      </Animated.View>
      <Animated.View pointerEvents="box-none" style={[styles.navInner, settingsPosition]}>
        <Pressable
          accessibilityLabel={t('screens.settings.title')}
          accessibilityRole="button"
          onPress={settings}
          style={({ pressed }) => [styles.target, pressed && styles.pressed]}
        >
          <TaskSymbol name="gearshape" fallback={Settings} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function QuickAdd({
  busy,
  add,
}: {
  busy: boolean;
  add: (title: string) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const surface = useGlass();
  const [title, setTitle] = useState('');
  const inputStyle = useTextStyle('input', title || t('screens.todo.quickAdd'));
  const [saving, setSaving] = useState(false);
  const disabled = busy || saving || !title.trim();
  async function submit() {
    if (disabled) return;
    setSaving(true);
    try {
      if (await add(title.trim())) setTitle('');
    } finally {
      setSaving(false);
    }
  }
  return (
    <View style={styles.quick}>
      <TextInput
        value={title}
        onChangeText={setTitle}
        editable={!saving}
        maxLength={255}
        placeholder={t('screens.todo.quickAdd')}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={t('screens.todo.quickAdd')}
        returnKeyType="done"
        keyboardAppearance="light"
        onSubmitEditing={submit}
        style={[inputStyle, styles.input, { backgroundColor: surface.input }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('screens.todo.quickAdd')}
        disabled={disabled}
        accessibilityState={{ disabled, busy: saving }}
        onPress={submit}
        style={({ pressed }) => [
          styles.target,
          disabled && { opacity: 0.5 },
          pressed && styles.pressed,
        ]}
      >
        <TaskSymbol name="plus.circle.fill" fallback={PlusCircle} size={34} />
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  nav: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: barHeight,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navInner: {
    width: '100%',
    maxWidth: 680,
    alignItems: 'flex-end',
    paddingRight: 12,
  },
  material: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 56,
    overflow: 'hidden',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  compact: { maxWidth: '100%', textAlign: 'center', fontSize: 15, lineHeight: 21 },
  target: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  pressed: { opacity: 0.65 },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    color: colors.textPrimary,

    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
