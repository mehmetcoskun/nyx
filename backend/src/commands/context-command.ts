import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { buildPromptContext } from '#src/context/prompt-context';
import { buildSessionContext } from '#src/context/session-context';
import { openIndex } from '#src/search/index-database';
import { syncIndex } from '#src/search/sync-index';
import { requireVault } from '#src/vault/current-vault';

// Shows exactly what an agent receives; also the way in for clients without hooks.
export const contextCommand: Command = {
  name: 'context',
  run: (args) => {
    const parsed = parseOptions(args, { cwd: { type: 'string' } });
    const vault = requireVault();
    const prompt = parsed.positionals.join(' ').trim();
    if (prompt.length === 0) {
      writeLine(buildSessionContext(vault, optionText(parsed, 'cwd') ?? process.cwd()));
      return;
    }
    const database = openIndex(vault);
    syncIndex(database, vault);
    writeLine(buildPromptContext(database, vault, prompt, []).text);
    database.close();
  },
};
