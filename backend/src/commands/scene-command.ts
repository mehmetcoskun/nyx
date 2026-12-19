import { join } from 'node:path';
import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { makeScene } from '#src/scene/make-scene';
import { requireVault } from '#src/vault/current-vault';

// The file opens in any browser; --from changes an earlier scene and keeps it as a new version.
export const sceneCommand: Command = {
  name: 'scene',
  run: async (args) => {
    const parsed = parseOptions(args, { from: { type: 'string' } });
    const description = parsed.positionals.join(' ').trim();
    if (description.length === 0) throw new NyxError('errors.missingOption', { option: 'description' });
    const vault = requireVault();
    const creation = await makeScene(vault, { description, from: optionText(parsed, 'from') ?? undefined });
    for (const file of creation.files) writeLine(t('studio.made', { path: join(vault, file) }));
  },
};
