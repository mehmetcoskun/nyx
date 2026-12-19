import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setLanguage } from '#src/locales/translate';
import { createVault } from '#src/vault/create-vault';

export type Sandbox = { vault: string; cleanup: () => void };

// Each test gets its own config folder and vault, so the real ~/.config/nyx is never touched.
export function createSandbox(): Sandbox {
  const root = mkdtempSync(join(tmpdir(), 'nyx-test-'));
  process.env['NYX_CONFIG_DIR'] = join(root, 'config');
  const vault = createVault(join(root, 'vault'), 'tr');
  setLanguage('en');
  return { vault, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}
