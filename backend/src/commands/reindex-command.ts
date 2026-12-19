import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { t } from '#src/locales/translate';
import { openIndex } from '#src/search/index-database';
import { syncIndex } from '#src/search/sync-index';
import { requireVault } from '#src/vault/current-vault';

export const reindexCommand: Command = {
  name: 'reindex',
  run: () => {
    const vault = requireVault();
    const database = openIndex(vault);
    const result = syncIndex(database, vault);
    database.close();
    writeLine(t('reindex.done', { ...result }));
  },
};
