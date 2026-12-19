import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { runDream } from '#src/dream/run-dream';
import { t } from '#src/locales/translate';
import { requireVault } from '#src/vault/current-vault';

export const DEFAULT_DREAM_DAYS = 7;

// Reads the person's own recent messages to their agents and turns lasting rules and decisions into drafts for approval.
export const dreamCommand: Command = {
  name: 'dream',
  run: async (args) => {
    const parsed = parseOptions(args, { days: { type: 'string' } });
    const days = Number(optionText(parsed, 'days') ?? DEFAULT_DREAM_DAYS);
    const result = await runDream(requireVault(), Number.isFinite(days) && days > 0 ? days : DEFAULT_DREAM_DAYS);
    writeLine(t('dream.done', { prompts: result.prompts, added: result.added, skipped: result.skipped }));
  },
};
