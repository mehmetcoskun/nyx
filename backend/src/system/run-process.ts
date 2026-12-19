import { spawnSync } from 'node:child_process';

export type ProcessResult = { isOk: boolean; output: string };

export function runProcess(command: string, args: string[], cwd?: string, input?: string): ProcessResult {
  const result = spawnSync(command, args, { cwd, input, encoding: 'utf8' });
  if (result.error) return { isOk: false, output: result.error.message };
  return { isOk: result.status === 0, output: `${result.stdout}${result.stderr}`.trim() };
}

export function hasCommand(command: string): boolean {
  const finder = process.platform === 'win32' ? 'where' : 'which';
  return runProcess(finder, [command]).isOk;
}
