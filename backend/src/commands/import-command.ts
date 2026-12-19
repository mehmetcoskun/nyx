import { readFileSync } from 'node:fs';
import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionFlag, parseOptions } from '#src/cli/parse-options';
import { readStdin } from '#src/cli/read-stdin';
import { t } from '#src/locales/translate';
import { copyToClipboard } from '#src/system/clipboard';
import { importNotes } from '#src/transfer/import-notes';
import { formatNoteBlock, parseNoteBlocks } from '#src/transfer/note-blocks';
import { requireVault } from '#src/vault/current-vault';

const STDIN_SOURCE = '-';
const PROMPT_ACTION = 'prompt';

function writePrompt(): void {
  const example = formatNoteBlock({ type: 'person', title: t('import.exampleTitle'), tags: [t('import.exampleTag')], body: t('import.exampleBody') });
  const prompt = t('import.prompt', { example });
  writeLine(prompt);
  writeLine(copyToClipboard(prompt) ? t('import.copied') : t('import.copyFailed'));
}

// Without --yes nothing is written: the user first sees which notes would be created.
export const importCommand: Command = {
  name: 'import',
  run: async (args) => {
    const parsed = parseOptions(args, { yes: { type: 'boolean' } });
    const source = parsed.positionals[0];
    if (source === PROMPT_ACTION) return writePrompt();
    if (!source) throw new NyxError('errors.missingSource');
    const text = source === STDIN_SOURCE ? await readStdin() : readFileSync(source, 'utf8');
    const blocks = parseNoteBlocks(text);
    if (blocks.length === 0) throw new NyxError('errors.noBlocks');
    for (const block of blocks) writeLine(`- [${block.type}] ${block.title}`);
    if (!optionFlag(parsed, 'yes')) return writeLine(t('import.preview', { number: blocks.length }));
    const saved = importNotes(requireVault(), blocks);
    writeLine(t('import.saved', { number: saved.length }));
  },
};
