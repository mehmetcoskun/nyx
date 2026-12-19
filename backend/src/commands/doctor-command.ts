import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import type { CheckResult, CheckStatus } from '#src/doctor/check';
import { clientChecks, launcherChecks, optionalToolChecks } from '#src/doctor/tool-checks';
import { hookErrorCheck, indexCheck, vaultCheck } from '#src/doctor/vault-checks';
import { t } from '#src/locales/translate';
import { findVault } from '#src/vault/current-vault';

const MARKS: Record<CheckStatus, string> = { ok: '✓', warn: '⚠', fail: '✗' };

function collect(): CheckResult[] {
  const vault = findVault();
  const vaultResults = vault ? [indexCheck(vault), hookErrorCheck(vault)] : [];
  return [vaultCheck(vault), ...vaultResults, ...launcherChecks(), ...clientChecks(), ...optionalToolChecks()];
}

export const doctorCommand: Command = {
  name: 'doctor',
  run: () => {
    const results = collect();
    for (const check of results) writeLine(`${MARKS[check.status]} ${t(check.key, check.values)}`);
    return results.some((check) => check.status === 'fail') ? 1 : 0;
  },
};
