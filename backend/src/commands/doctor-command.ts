import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import type { CheckStatus } from '#src/doctor/check';
import { runChecks } from '#src/doctor/run-checks';
import { t } from '#src/locales/translate';

const MARKS: Record<CheckStatus, string> = { ok: '✓', warn: '⚠', fail: '✗' };

export const doctorCommand: Command = {
  name: 'doctor',
  run: () => {
    const results = runChecks();
    for (const check of results) writeLine(`${MARKS[check.status]} ${t(check.key, check.values)}`);
    return results.some((check) => check.status === 'fail') ? 1 : 0;
  },
};
