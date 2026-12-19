import { NyxError } from '#src/cli/nyx-error';
import { runProcess } from '#src/system/run-process';

// The lock file decides the versions, so an install never pulls something nobody tested.
export function installPackages(appDir: string): void {
  const result = runProcess('bun', ['install', '--frozen-lockfile'], appDir);
  if (!result.isOk) throw new NyxError('errors.installFailed', { detail: result.output });
}
