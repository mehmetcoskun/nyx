import { homedir } from 'node:os';
import { join } from 'node:path';
import { readJsonObject, readString, writeJsonObject } from './json-file';

const CONFIG_FILE = 'config.json';
const VAULT_KEY = 'vault';

// NYX_CONFIG_DIR lets tests and dry runs use a sandbox instead of the real home folder.
export function configDir(): string {
  return process.env['NYX_CONFIG_DIR'] ?? join(homedir(), '.config', 'nyx');
}

function configPath(): string {
  return join(configDir(), CONFIG_FILE);
}

export function readConfiguredVault(): string | null {
  return process.env['NYX_VAULT'] ?? readString(readJsonObject(configPath()), VAULT_KEY);
}

export function writeConfiguredVault(vault: string): void {
  const config = readJsonObject(configPath());
  writeJsonObject(configPath(), { ...config, [VAULT_KEY]: vault });
}
