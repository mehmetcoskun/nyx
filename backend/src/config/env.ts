import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '#src/setup/tool-paths';

const ENV_LINE = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/;
const QUOTES = /^(["'])(.*)\1$/;

// Hooks run inside whatever project the agent has open, so the keys are read from Nyx's own .env, not the working folder.
export function loadEnv(): void {
  const file = join(repoRoot(), 'backend', '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = ENV_LINE.exec(line);
    const [, key, raw] = match ?? [];
    if (key && raw !== undefined && process.env[key] === undefined) process.env[key] = raw.replace(QUOTES, '$2');
  }
}

export function readEnv(key: string): string | null {
  const value = process.env[key];
  return value && value.length > 0 ? value : null;
}
