import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { getLanguage, isLanguage, t } from '#src/locales/translate';
import { createVault } from '#src/vault/create-vault';

const DEFAULT_VAULT_NAME = 'Nyx';

export const initCommand: Command = {
  name: 'init',
  run: (args) => {
    const parsed = parseOptions(args, { lang: { type: 'string' } });
    const language = optionText(parsed, 'lang') ?? getLanguage();
    if (!isLanguage(language)) throw new NyxError('errors.badLanguage', { language });
    const vault = createVault(parsed.positionals[0] ?? join(homedir(), DEFAULT_VAULT_NAME), language);
    writeLine(t('init.done', { vault }));
  },
};
