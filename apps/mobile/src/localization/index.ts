import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { LanguageCode } from '@smart-note/shared-types';
import en from './en.json';
import ta from './ta.json';

export const resources = {
  en: { translation: en },
  ta: { translation: ta },
} as const;

export function resolveInitialLanguage(localeTag?: string | null): LanguageCode {
  if (localeTag && localeTag.toLowerCase().startsWith('ta')) {
    return 'ta';
  }
  return 'en';
}

export async function initializeI18n(initialLanguage: LanguageCode = 'en'): Promise<typeof i18n> {
  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources,
      lng: initialLanguage,
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false,
      },
    });
  }
  return i18n;
}

export async function setAppLanguage(language: LanguageCode): Promise<void> {
  await i18n.changeLanguage(language);
}

export { i18n };
