import { chmodSync, existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { runProcess } from '#src/system/run-process';
import { binDir, cliEntry, launcherPath } from './tool-paths';

const EXECUTABLE_MODE = 0o755;
const LAUNCHER_ENV = 'NYX_LAUNCHER';
// The launcher runs inside other projects, so it must not pick up their settings.
const COMPILE_ARGS = ['build', '--compile', '--no-compile-autoload-dotenv', '--no-compile-autoload-bunfig'];

// Agents can be started with a short PATH that lacks Bun's folder, so the launcher names Bun by its full path.
function shellLauncher(): string {
  return `#!/bin/sh\nexec "${process.execPath}" "${cliEntry()}" "$@"\n`;
}

function windowsLauncher(): string {
  const command = `[${JSON.stringify(process.execPath)}, ${JSON.stringify(cliEntry())}, ...process.argv.slice(2)]`;
  const env = `{ ...process.env, ${LAUNCHER_ENV}: process.execPath }`;
  return `const child = Bun.spawnSync(${command}, { stdio: ['inherit', 'inherit', 'inherit'], env: ${env} });\nprocess.exit(child.exitCode);\n`;
}

// Windows can name one folder in two ways (RUNNER~1 and runneradmin), so the real paths are compared.
function isRunningLauncher(path: string): boolean {
  const running = process.env[LAUNCHER_ENV];
  return running !== undefined && existsSync(running) && existsSync(path) && realpathSync.native(running) === realpathSync.native(path);
}

// A .cmd file cuts arguments at the first line break and Git Bash does not find it by its short name, so Windows gets a real program.
function buildWindowsLauncher(path: string): void {
  // Windows locks a running program; one that started this setup already points here and needs no rebuild.
  if (isRunningLauncher(path)) return;
  const dir = mkdtempSync(join(tmpdir(), 'nyx-launcher-'));
  try {
    const source = join(dir, 'nyx.ts');
    writeFileSync(source, windowsLauncher());
    const result = runProcess(process.execPath, [...COMPILE_ARGS, source, '--outfile', path]);
    if (!result.isOk) throw new NyxError('errors.launcherFailed', { detail: result.output });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// A tiny launcher instead of a symlink keeps working when the repository is moved and re-linked.
export function installLauncher(): string {
  mkdirSync(binDir(), { recursive: true });
  const path = launcherPath();
  if (process.platform === 'win32') {
    buildWindowsLauncher(path);
    return path;
  }
  writeFileSync(path, shellLauncher());
  chmodSync(path, EXECUTABLE_MODE);
  return path;
}

export function isBinDirOnPath(): boolean {
  const separator = process.platform === 'win32' ? ';' : ':';
  return (process.env['PATH'] ?? '').split(separator).includes(binDir());
}
