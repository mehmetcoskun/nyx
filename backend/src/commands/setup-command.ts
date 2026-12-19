import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { getLanguage, isLanguage, t } from '#src/locales/translate';
import { installLauncher, isBinDirOnPath } from '#src/setup/install-launcher';
import { binDir } from '#src/setup/tool-paths';
import { createVault } from '#src/vault/create-vault';
import { findVault } from '#src/vault/current-vault';

const DEFAULT_VAULT_NAME = 'Nyx';

// Setup never touches agent settings; connecting Claude Code or Codex is a separate, explicit step.
export const setupCommand: Command = {
  name: 'setup',
  run: (args) => {
    const parsed = parseOptions(args, { lang: { type: 'string' } });
    const language = optionText(parsed, 'lang') ?? getLanguage();
    if (!isLanguage(language)) throw new NyxError('errors.badLanguage', { language });
    const vault = createVault(parsed.positionals[0] ?? findVault() ?? join(homedir(), DEFAULT_VAULT_NAME), language);
    writeLine(t('setup.vaultReady', { vault }));
    writeLine(t('setup.launcher', { path: installLauncher() }));
    if (!isBinDirOnPath()) writeLine(t('setup.addToPath', { dir: binDir() }));
    writeLine(t('setup.next'));
  },
};
