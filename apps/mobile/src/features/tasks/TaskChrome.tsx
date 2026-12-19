import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useTranslation } from 'react-i18next';
import { PlusCircle, Settings, type LucideIcon } from 'lucide-react-native';
import Animated, { useAnimatedStyle, interpolate, type SharedValue } from 'react-native-reanimated';
import { lightColors as colors } from '@/theme';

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
  return (
    <View pointerEvents="box-none" style={styles.nav}>
      <Animated.View
        pointerEvents="none"
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[StyleSheet.absoluteFill, compact]}
      >
        <BlurView intensity={90} tint="systemChromeMaterial" style={styles.material}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.compact}>
            {t('screens.todo.title')}
          </Text>
        </BlurView>
      </Animated.View>
      <Pressable
        accessibilityLabel={t('screens.settings.title')}
        accessibilityRole="button"
        onPress={settings}
        style={({ pressed }) => [styles.target, pressed && styles.pressed]}
      >
        <TaskSymbol name="gearshape" fallback={Settings} />
      </Pressable>
    </View>
  );
}

export function QuickAdd({
  busy,
  add,
  measure,
}: {
  busy: boolean;
  add: (title: string) => Promise<boolean>;
  measure: (height: number) => void;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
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
    <BlurView
      tint="systemChromeMaterial"
      intensity={90}
      onLayout={(event) => measure(event.nativeEvent.layout.height)}
      style={styles.quick}
    >
      <TextInput
        value={title}
        onChangeText={setTitle}
        editable={!saving}
        maxLength={255}
        placeholder={t('screens.todo.quickAdd')}
        placeholderTextColor={colors.textSecondary}
        accessibilityLabel={t('screens.todo.quickAdd')}
        returnKeyType="done"
        onSubmitEditing={submit}
        style={styles.input}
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
    </BlurView>
  );
}
const styles = StyleSheet.create({
  nav: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: barHeight,
    alignItems: 'flex-end',
    justifyContent: 'center',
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
  compact: { fontSize: 17, fontWeight: '600', color: colors.textPrimary },
  target: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  pressed: { opacity: 0.65 },
  quick: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    overflow: 'hidden',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    color: colors.textPrimary,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
