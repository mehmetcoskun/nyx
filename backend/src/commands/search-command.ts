import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionFlag, optionNumber, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { openIndex } from '#src/search/index-database';
import { searchNotes } from '#src/search/search-notes';
import { syncIndex } from '#src/search/sync-index';
import { requireVault } from '#src/vault/current-vault';

const DEFAULT_LIMIT = 10;

export const searchCommand: Command = {
  name: 'search',
  run: (args) => {
    const parsed = parseOptions(args, { limit: { type: 'string' }, private: { type: 'boolean' } });
    const query = parsed.positionals.join(' ');
    if (query.trim().length === 0) throw new NyxError('errors.emptyQuery');
    const vault = requireVault();
    const database = openIndex(vault);
    syncIndex(database, vault);
    const options = { limit: optionNumber(parsed, 'limit', DEFAULT_LIMIT), isPrivateIncluded: optionFlag(parsed, 'private') };
    const hits = searchNotes(database, vault, query, options);
    database.close();
    if (hits.length === 0) writeLine(t('search.empty'));
    for (const hit of hits) writeLine(`${hit.path} — ${hit.title}\n  ${hit.excerpt}`);
  },
};
