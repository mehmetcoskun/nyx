import { loadEnv } from '#src/config/env';
import { getLanguage, isLanguage, setLanguage, t } from '#src/locales/translate';
import { findVault } from '#src/vault/current-vault';
import { readVaultLanguage } from '#src/vault/vault-settings';
import { COMMANDS } from './commands';
import { NyxError } from './nyx-error';
import { writeError, writeLine } from './output';

const TURKISH_LOCALE_PREFIX = 'tr';
const COMMAND_COLUMN_WIDTH = 10;
const HELP_NAMES = new Set(['help', '--help', '-h']);

function chooseLanguage(): void {
  const vault = findVault();
  const vaultLanguage = vault ? readVaultLanguage(vault) : null;
  const envLanguage = process.env['NYX_LANG'] ?? (process.env['LANG']?.startsWith(TURKISH_LOCALE_PREFIX) ? 'tr' : 'en');
  setLanguage(vaultLanguage ?? (isLanguage(envLanguage) ? envLanguage : getLanguage()));
}

function writeHelp(): void {
  writeLine(t('help.usage'));
  for (const command of COMMANDS) writeLine(`  ${command.name.padEnd(COMMAND_COLUMN_WIDTH)} ${t(`commands.${command.name}`)}`);
}

export async function runCli(args: string[]): Promise<number> {
  loadEnv();
  chooseLanguage();
  const [name, ...rest] = args;
  if (name === undefined || HELP_NAMES.has(name)) {
    writeHelp();
    return 0;
  }
  const command = COMMANDS.find((candidate) => candidate.name === name);
  try {
    if (!command) throw new NyxError('errors.unknownCommand', { name });
    return (await command.run(rest)) ?? 0;
  } catch (error) {
    writeError(error instanceof NyxError ? t(error.key, error.values) : String(error));
    return 1;
  }
}
