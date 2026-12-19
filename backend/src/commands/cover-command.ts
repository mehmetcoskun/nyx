import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { makeCovers } from '#src/studio/make-covers';
import { requireVault } from '#src/vault/current-vault';

const DEFAULT_COVERS = 3;

export const coverCommand: Command = {
  name: 'cover',
  run: async (args) => {
    const parsed = parseOptions(args, { subtitle: { type: 'string' }, format: { type: 'string' }, count: { type: 'string' }, idea: { type: 'string' } });
    const title = parsed.positionals.join(' ').trim();
    if (title.length === 0) throw new NyxError('errors.missingOption', { option: 'title' });
    const creation = await makeCovers(requireVault(), {
      title,
      subtitle: optionText(parsed, 'subtitle') ?? '',
      idea: optionText(parsed, 'idea') ?? '',
      format: optionText(parsed, 'format') ?? 'youtube',
      count: Number(optionText(parsed, 'count') ?? DEFAULT_COVERS),
    });
    for (const file of creation.files) writeLine(t('studio.made', { path: file }));
  },
};
