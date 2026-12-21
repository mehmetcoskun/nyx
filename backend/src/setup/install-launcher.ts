import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { binDir, cliEntry, launcherPath } from './tool-paths';

const EXECUTABLE_MODE = 0o755;

// Agents can be started with a short PATH that lacks Bun's folder, so the launcher names Bun by its full path.
function launcherScript(): string {
  const bun = process.execPath;
  if (process.platform === 'win32') return `@echo off\r\n"${bun}" "${cliEntry()}" %*\r\n`;
  return `#!/bin/sh\nexec "${bun}" "${cliEntry()}" "$@"\n`;
}

// A tiny launcher instead of a symlink keeps working when the repository is moved and re-linked.
export function installLauncher(): string {
  mkdirSync(binDir(), { recursive: true });
  const path = launcherPath();
  writeFileSync(path, launcherScript());
  chmodSync(path, EXECUTABLE_MODE);
  return path;
}

export function isBinDirOnPath(): boolean {
  const separator = process.platform === 'win32' ? ';' : ':';
  return (process.env['PATH'] ?? '').split(separator).includes(binDir());
}
