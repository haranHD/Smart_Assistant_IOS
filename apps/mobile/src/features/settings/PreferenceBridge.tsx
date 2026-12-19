import { useEffect } from 'react';
import { AppState } from 'react-native';
import { usePreferences } from './account';
import { setAppLanguage } from '@/localization';
import { useAppPreferencesStore } from '@/store/useAppPreferencesStore';
export function PreferenceBridge() {
  const { data, refetch } = usePreferences();
  const setLanguage = useAppPreferencesStore((s) => s.setLanguage);
  useEffect(() => {
    if (data) {
      setLanguage(data.language);
      void setAppLanguage(data.language);
    }
  }, [data?.language, setLanguage]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (v) => {
      if (v === 'active') void refetch();
    });
    return () => sub.remove();
  }, [refetch]);
  return null;
}
