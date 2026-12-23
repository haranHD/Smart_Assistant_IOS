import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { lightColors, spacing } from '@/theme';
import { AppText } from './AppText';

export const PopupContext = createContext<(key?: string) => void>(() => {});
export const usePagePopup = () => useContext(PopupContext);

export function useSavePopup() {
  const { t } = useTranslation();
  const [event, setEvent] = useState<{ key: string }>();
  const show = useCallback((key = 'planner.saved') => setEvent({ key }), []);
  useEffect(() => {
    if (!event) return;
    const timer = setTimeout(() => setEvent(undefined), 1800);
    return () => clearTimeout(timer);
  }, [event]);
  const key = event?.key;
  const popup = key ? (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: spacing.lg,
        alignSelf: 'center',
        backgroundColor: lightColors.success,
        borderRadius: 24,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
      }}
    >
      <AppText accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ color: lightColors.white }}>
        {t(key)}
      </AppText>
    </View>
  ) : null;
  return { show, popup };
}
