import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { optionFlag, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { rollbackTool, updateTool } from '#src/update/update-tool';

export const updateCommand: Command = {
  name: 'update',
  run: (args) => {
    const parsed = parseOptions(args, { rollback: { type: 'boolean' } });
    if (optionFlag(parsed, 'rollback')) {
      writeLine(t('update.rolledBack', { ...rollbackTool() }));
      return;
    }
    const result = updateTool();
    writeLine(t(result.from === result.to ? 'update.current' : 'update.updated', { ...result }));
  },
};
