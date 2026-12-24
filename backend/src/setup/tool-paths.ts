import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAUNCHER_NAME = 'nyx';
const WINDOWS_LAUNCHER_NAME = 'nyx.exe';

// This file lives in backend/src/setup, so the repository root is three folders up.
export function repoRoot(): string {
  return fileURLToPath(new URL('../../../', import.meta.url));
}

export function cliEntry(): string {
  return join(repoRoot(), 'backend', 'src', 'cli.ts');
}

// NYX_BIN_DIR lets tests and dry runs put the launcher in a sandbox.
export function binDir(): string {
  return process.env['NYX_BIN_DIR'] ?? join(homedir(), '.local', 'bin');
}

export function launcherPath(): string {
  return join(binDir(), process.platform === 'win32' ? WINDOWS_LAUNCHER_NAME : LAUNCHER_NAME);
}
