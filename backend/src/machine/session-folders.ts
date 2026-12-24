import { basename } from 'node:path';
import { findProject } from '#src/context/find-project';
import { runProcess } from '#src/system/run-process';

const LINE_KINDS = { pid: 'p', folder: 'n' };

// lsof prints one field per line: p<pid>, then n<folder>.
export function parseFolders(output: string): Map<number, string> {
  const folders = new Map<number, string>();
  let pid = 0;
  for (const line of output.split('\n')) {
    if (line.startsWith(LINE_KINDS.pid)) pid = Number(line.slice(1));
    if (line.startsWith(LINE_KINDS.folder)) folders.set(pid, line.slice(1));
  }
  return folders;
}

const known = new Map<number, string | null>();

// A session stays in the folder it was opened in, so each one is looked up once.
export function readProject(vault: string, pid: number): string | null {
  const cached = known.get(pid);
  if (cached !== undefined) return cached;
  const folder = parseFolders(runProcess('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fpn']).output).get(pid);
  const project = folder ? (findProject(vault, folder)?.title ?? (basename(folder) || null)) : null;
  known.set(pid, project);
  return project;
}
