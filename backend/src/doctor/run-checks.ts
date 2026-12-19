import { findVault } from '#src/vault/current-vault';
import type { CheckResult } from './check';
import { clientChecks, launcherChecks, optionalToolChecks } from './tool-checks';
import { hookErrorCheck, indexCheck, vaultCheck } from './vault-checks';

export function runChecks(): CheckResult[] {
  const vault = findVault();
  const vaultResults = vault ? [indexCheck(vault), hookErrorCheck(vault)] : [];
  return [vaultCheck(vault), ...vaultResults, ...launcherChecks(), ...clientChecks(), ...optionalToolChecks()];
}
