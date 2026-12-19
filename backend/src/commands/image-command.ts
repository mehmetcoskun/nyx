import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { makeImages } from '#src/studio/make-images';
import { requireVault } from '#src/vault/current-vault';

export const imageCommand: Command = {
  name: 'image',
  run: async (args) => {
    const parsed = parseOptions(args, { format: { type: 'string' }, count: { type: 'string' }, reference: { type: 'string' } });
    const prompt = parsed.positionals.join(' ').trim();
    if (prompt.length === 0) throw new NyxError('errors.missingOption', { option: 'prompt' });
    const creation = await makeImages(requireVault(), {
      prompt,
      format: optionText(parsed, 'format') ?? 'square',
      count: Number(optionText(parsed, 'count') ?? 1),
      reference: optionText(parsed, 'reference') ?? undefined,
    });
    for (const file of creation.files) writeLine(t('studio.made', { path: file }));
  },
};
