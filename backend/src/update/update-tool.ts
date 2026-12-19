import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { configDir } from '#src/config/global-config';
import { readJsonObject, readString, writeJsonObject } from '#src/config/json-file';
import { installPackages } from '#src/setup/install-packages';
import { repoRoot } from '#src/setup/tool-paths';
import { runProcess } from '#src/system/run-process';

export type UpdateResult = { from: string; to: string };

const UPDATE_STATE = 'update.json';
const PREVIOUS_KEY = 'previous';

function git(args: string[]): string {
  const result = runProcess('git', ['-C', repoRoot(), ...args]);
  if (!result.isOk) throw new NyxError('errors.gitFailed', { detail: result.output });
  return result.output;
}

function hasLocalChanges(): boolean {
  return git(['status', '--porcelain']).length > 0;
}

function currentCommit(): string {
  return git(['rev-parse', 'HEAD']);
}

// The built page belongs to the old code, so it is removed and nyx web builds it again.
function installAll(): void {
  for (const app of ['backend', 'frontend']) {
    installPackages(join(repoRoot(), app));
  }
  rmSync(join(repoRoot(), 'frontend', 'dist'), { recursive: true, force: true });
}

function statePath(): string {
  return join(configDir(), UPDATE_STATE);
}

// Local edits would be overwritten by a pull, so the update stops and says so instead.
export function updateTool(): UpdateResult {
  if (hasLocalChanges()) throw new NyxError('errors.localChanges');
  const from = currentCommit();
  git(['pull', '--ff-only']);
  const to = currentCommit();
  if (from !== to) {
    installAll();
    writeJsonObject(statePath(), { [PREVIOUS_KEY]: from });
  }
  return { from, to };
}

export function rollbackTool(): UpdateResult {
  const previous = readString(readJsonObject(statePath()), PREVIOUS_KEY);
  if (!previous) throw new NyxError('errors.noRollback');
  if (hasLocalChanges()) throw new NyxError('errors.localChanges');
  const from = currentCommit();
  git(['checkout', '--quiet', previous]);
  installAll();
  return { from, to: previous };
}
