import { lightColors } from '@/theme/colors';
import { RequestFailure, Skeleton } from '../lifecycle/States';
import { PopupContext, useSavePopup } from '@/components/ui/SavePopup';
import { GlassSurface, Reflection } from '@/components/ui/GlassSurface';
import { Children, type ReactNode } from 'react';
import { Stack } from 'expo-router';
import { View, Pressable, ActivityIndicator, StyleSheet, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/ui';
import { useAppTheme } from '@/theme';
export function Page({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useTranslation();
  const { show, popup } = useSavePopup();
  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}>
      <Reflection strength={0.35} />
      <Stack.Screen
        options={{
          title: t('account.' + title),
          headerBackButtonDisplayMode: 'minimal',
          headerShadowVisible: false,
        }}
      />
      <ScrollView
        automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <PopupContext.Provider value={show}>{children}</PopupContext.Provider>
      </ScrollView>
      {popup}
    </SafeAreaView>
  );
}
export function Group({
  label,
  children,
  foot,
}: {
  label?: string;
  children: ReactNode;
  foot?: string;
}) {
  const { colors, radii } = useAppTheme();
  return (
    <View style={{ gap: 7 }}>
      {label ? (
        <AppText variant="sectionHeading" tone="secondary" style={{ marginLeft: 12 }}>
          {label}
        </AppText>
      ) : null}
      <GlassSurface>
        <View style={{ borderRadius: radii.lg - 1, overflow: 'hidden' }}>
          {Children.toArray(children).map((child, i) => (
            <View key={i}>
              {i > 0 ? (
                <View
                  style={{
                    height: StyleSheet.hairlineWidth,
                    marginLeft: 16,
                    backgroundColor: colors.divider,
                  }}
                />
              ) : null}
              {child}
            </View>
          ))}
        </View>
      </GlassSurface>
      {foot ? (
        <AppText tone="accent" variant="caption" style={{ marginHorizontal: 12 }}>
          {foot}
        </AppText>
      ) : null}
    </View>
  );
}
export function Row({
  label,
  value,
  icon: Icon,
  selected,
  onPress,
  disabled,
  children,
  leading,
}: {
  label: string;
  value?: string;
  icon?: LucideIcon;
  selected?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  children?: ReactNode;
  leading?: ReactNode;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      disabled={disabled || !onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessible={!!onPress}
      accessibilityState={{ selected, disabled }}
      aria-pressed={selected}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.surfaceSecondary : 'transparent',
        paddingHorizontal: 15,
        paddingVertical: 12,
        gap: 12,
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
      })}
    >
      {leading}
      {Icon ? (
        <View
          style={{
            backgroundColor: colors.settingsTint,
            width: 30,
            height: 30,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={18} color={colors.primary} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 3 }}>
        <AppText variant={leading ? 'cardHeading' : 'body'}>{label}</AppText>
        {leading && value ? (
          <AppText variant="description" tone="secondary">
            {value}
          </AppText>
        ) : null}
      </View>
      {!leading && value ? (
        <AppText tone="secondary" style={{ maxWidth: '54%' }}>
          {value}
        </AppText>
      ) : null}
      {children ??
        (selected ? (
          <Check color={colors.primary} size={21} />
        ) : onPress && selected === undefined ? (
          <ChevronRight size={18} color={colors.textSecondary} />
        ) : null)}
    </Pressable>
  );
}
export function Loading({
  query,
}: {
  query: {
    isPending: boolean;
    isError: boolean;
    error?: unknown;
    isFetching?: boolean;
    refetch: () => unknown;
  };
}) {
  return query.isPending ? (
    <Skeleton kind="settings" />
  ) : query.isError ? (
    <RequestFailure error={query.error} retry={query.refetch} busy={query.isFetching} />
  ) : null;
}
export function Result({
  mutation,
}: {
  mutation: { isPending: boolean; isSuccess: boolean; isError: boolean };
}) {
  const { t } = useTranslation();
  return mutation.isPending ? (
    <ActivityIndicator color={lightColors.primary} />
  ) : mutation.isError ? (
    <AppText accessibilityLiveRegion="polite" tone="error">
      {t('planner.failed')}
    </AppText>
  ) : null;
}
