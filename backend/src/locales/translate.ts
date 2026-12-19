import i18next from 'i18next';
import en from './en.json';
import tr from './tr.json';

export type Language = 'en' | 'tr';

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'tr';
}

void i18next.init({
  lng: 'en',
  fallbackLng: 'en',
  initAsync: false,
  interpolation: { escapeValue: false },
  resources: { en: { translation: en }, tr: { translation: tr } },
});

export function setLanguage(language: Language): void {
  void i18next.changeLanguage(language);
}

// The language a model is asked to answer in.
export const LANGUAGE_NAMES: Record<Language, string> = { en: 'English', tr: 'Turkish' };

export function getLanguage(): Language {
  return isLanguage(i18next.language) ? i18next.language : 'en';
}

export const t = i18next.t;
