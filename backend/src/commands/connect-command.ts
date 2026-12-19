import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionFlag, parseOptions } from '#src/cli/parse-options';
import { findClient } from '#src/connect/clients';
import { applyConnection, planConnection } from '#src/connect/connect-client';
import { t } from '#src/locales/translate';

export const connectCommand: Command = {
  name: 'connect',
  run: (args) => {
    const parsed = parseOptions(args, { 'dry-run': { type: 'boolean' }, remove: { type: 'boolean' } });
    const name = parsed.positionals[0] ?? '';
    const client = findClient(name);
    if (!client) throw new NyxError('errors.unknownClient', { name });
    const isRemoving = optionFlag(parsed, 'remove');
    if (optionFlag(parsed, 'dry-run')) {
      const plan = planConnection(client, isRemoving);
      writeLine(t(plan.isChanged ? 'connect.preview' : 'connect.unchanged', { file: plan.file }));
      if (plan.isChanged) writeLine(plan.after);
      return;
    }
    const plan = applyConnection(client, isRemoving);
    const key = isRemoving ? 'connect.removed' : 'connect.connected';
    writeLine(t(plan.isChanged ? key : 'connect.unchanged', { file: plan.file, client: client.name }));
  },
};
