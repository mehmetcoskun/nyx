import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { writeConfiguredVault } from '#src/config/global-config';
import { setLanguage, t, type Language } from '#src/locales/translate';
import { INBOX_DIR, ME_FILE, NOTE_FOLDERS, RULES_FILE, STATE_DIR } from './layout';
import { writeVaultLanguage } from './vault-settings';

const GITIGNORE_FILE = '.gitignore';

function writeIfMissing(path: string, content: string): void {
  if (!existsSync(path)) writeFileSync(path, content);
}

// An existing folder is adopted as it is: only what is missing gets created, nothing is overwritten.
export function createVault(target: string, language: Language): string {
  const vault = resolve(target);
  setLanguage(language);
  for (const folder of [...Object.values(NOTE_FOLDERS), INBOX_DIR]) mkdirSync(join(vault, folder), { recursive: true });
  writeIfMissing(join(vault, ME_FILE), `${t('templates.me')}\n`);
  writeIfMissing(join(vault, RULES_FILE), `${t('templates.rules')}\n`);
  writeIfMissing(join(vault, GITIGNORE_FILE), `${STATE_DIR}/\n`);
  writeVaultLanguage(vault, language);
  writeConfiguredVault(vault);
  return vault;
}
