import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { readStdin } from '#src/cli/read-stdin';
import { handleHook } from '#src/hooks/handle-hook';
import { parseHookInput } from '#src/hooks/hook-input';
import { findVault } from '#src/vault/current-vault';
import { statePath } from '#src/vault/layout';

const DEFAULT_CLIENT = 'claude';
const ERROR_LOG = 'hook-errors.log';

// A hook must never stop the agent: failures go to a log file and the agent carries on without memory.
function logFailure(vault: string, error: unknown): void {
  const log = statePath(vault, ERROR_LOG);
  mkdirSync(dirname(log), { recursive: true });
  appendFileSync(log, `${new Date().toISOString()} ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`);
}

export const hookCommand: Command = {
  name: 'hook',
  run: async (args) => {
    const parsed = parseOptions(args, { client: { type: 'string' } });
    const vault = findVault();
    if (!vault) return;
    try {
      const input = parseHookInput(await readStdin());
      const output = handleHook({ vault, client: optionText(parsed, 'client') ?? DEFAULT_CLIENT, input, now: new Date().toISOString() });
      if (output.length > 0) writeLine(output);
    } catch (error) {
      logFailure(vault, error);
    }
  },
};
