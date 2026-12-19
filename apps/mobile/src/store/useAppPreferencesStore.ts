import { create } from 'zustand';
import type { LanguageCode } from '@smart-note/shared-types';

interface AppPreferencesState {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;
}

export const useAppPreferencesStore = create<AppPreferencesState>((set) => ({
  language: 'en',
  setLanguage: (language) => set({ language }),
}));
