import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { claudeHome, codexHome } from '#src/connect/clients';
import type { UsageClient } from './usage-entry';

export type LogFile = { path: string; client: UsageClient };

const LOG_EXTENSION = '.jsonl';

function walk(dir: string, found: string[]): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, found);
    if (entry.isFile() && entry.name.endsWith(LOG_EXTENSION)) found.push(path);
  }
}

// The same folders the agents themselves use, so sandboxes and custom installs are followed too.
function logRoots(): Record<UsageClient, string> {
  return {
    claude: join(claudeHome(), 'projects'),
    codex: join(codexHome(), 'sessions'),
  };
}

export function findLogFiles(): LogFile[] {
  return Object.entries(logRoots()).flatMap(([client, root]) => {
    const found: string[] = [];
    walk(root, found);
    return found.map((path) => ({ path, client: client === 'codex' ? 'codex' : 'claude' }));
  });
}
