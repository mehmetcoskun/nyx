import { join } from 'node:path';
import { readJsonObject, readString, writeJsonObject, type JsonObject } from '#src/config/json-file';
import { isLanguage, type Language } from '#src/locales/translate';
import { SETTINGS_FILE } from './layout';

const LANGUAGE_KEY = 'language';

function settingsPath(vault: string): string {
  return join(vault, SETTINGS_FILE);
}

function readSettings(vault: string): JsonObject {
  return readJsonObject(settingsPath(vault));
}

function readSetting(vault: string, key: string): string | null {
  return readString(readSettings(vault), key);
}

function writeSetting(vault: string, key: string, value: string): void {
  writeJsonObject(settingsPath(vault), { ...readSettings(vault), [key]: value });
}

export function readVaultLanguage(vault: string): Language | null {
  const language = readSetting(vault, LANGUAGE_KEY);
  return isLanguage(language) ? language : null;
}

export function writeVaultLanguage(vault: string, language: Language): void {
  writeSetting(vault, LANGUAGE_KEY, language);
}
