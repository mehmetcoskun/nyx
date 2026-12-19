import { spawn, spawnSync } from 'node:child_process';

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

// Long jobs (ffmpeg, whisper) run without blocking, so the web server keeps answering while a video is made.
export function runProcessAsync(command: string, args: string[]): Promise<ProcessResult> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let output = '';
    child.stderr.on('data', (chunk: Buffer) => {
      output += chunk.toString();
    });
    child.on('error', (error) => resolve({ isOk: false, output: error.message }));
    child.on('close', (code) => resolve({ isOk: code === 0, output: output.trim() }));
  });
}
