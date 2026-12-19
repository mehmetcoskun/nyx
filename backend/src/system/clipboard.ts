import { hasCommand, runProcess } from './run-process';

const CANDIDATES: Record<string, string[][]> = {
  darwin: [['pbcopy']],
  win32: [['clip']],
  linux: [['wl-copy'], ['xclip', '-selection', 'clipboard'], ['xsel', '--clipboard', '--input']],
};

export function copyToClipboard(text: string): boolean {
  const found = (CANDIDATES[process.platform] ?? []).find(([command]) => command !== undefined && hasCommand(command));
  if (!found) return false;
  const [command, ...args] = found;
  return command !== undefined && runProcess(command, args, undefined, text).isOk;
}
