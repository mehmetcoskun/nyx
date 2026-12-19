import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { readConfiguredVault } from '#src/config/global-config';

export function findVault(): string | null {
  const vault = readConfiguredVault();
  return vault && existsSync(vault) ? resolve(vault) : null;
}

export function requireVault(): string {
  const vault = findVault();
  if (!vault) throw new NyxError('errors.noVault');
  return vault;
}
