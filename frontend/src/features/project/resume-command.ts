const PLAIN_PATH = /^[\w./:\\-]+$/;

// Pasted into zsh or bash on macOS and Linux, and into PowerShell on Windows.
export function resumeCommand(dir: string, client: string): string {
  const isWindows = navigator.userAgent.includes('Windows');
  const escaped = dir.replaceAll("'", isWindows ? "''" : String.raw`'\''`);
  const folder = PLAIN_PATH.test(dir) ? dir : `'${escaped}'`;
  return isWindows ? `cd ${folder}; ${client}` : `cd ${folder} && ${client}`;
}
