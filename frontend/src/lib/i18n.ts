import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from '@/locales/en.json';
import tr from '@/locales/tr.json';

const FALLBACK_LANGUAGE = 'en';

// The vault decides the language; until it answers, the browser's own language is the best guess.
void i18next.use(initReactI18next).init({
  lng: navigator.language.startsWith('tr') ? 'tr' : FALLBACK_LANGUAGE,
  fallbackLng: FALLBACK_LANGUAGE,
  interpolation: { escapeValue: false },
  resources: { en: { translation: en }, tr: { translation: tr } },
});

export function setLanguage(language: string): void {
  if (i18next.language !== language) void i18next.changeLanguage(language);
}
