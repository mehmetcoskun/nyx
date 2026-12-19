import { homedir } from 'node:os';
import { join } from 'node:path';

export type Client = { name: string; configFile: () => string };

// The events Nyx answers; each client gets the same list so both behave alike.
export const HOOK_EVENTS = ['SessionStart', 'UserPromptSubmit', 'SessionEnd'];

// CLAUDE_CONFIG_DIR and CODEX_HOME are the clients' own overrides; tests point them at a sandbox.
export const CLIENTS: readonly Client[] = [
  { name: 'claude', configFile: () => join(process.env['CLAUDE_CONFIG_DIR'] ?? join(homedir(), '.claude'), 'settings.json') },
  { name: 'codex', configFile: () => join(process.env['CODEX_HOME'] ?? join(homedir(), '.codex'), 'hooks.json') },
];

export function findClient(name: string): Client | null {
  return CLIENTS.find((client) => client.name === name) ?? null;
}
