import { basename } from 'node:path';
import { findProject } from '#src/context/find-project';

const known = new Map<number, string | null>();

// A session stays in the folder it was opened in, so each one is looked up once.
export function readProject(vault: string, pid: number, readFolder: (pid: number) => string | null): string | null {
  const cached = known.get(pid);
  if (cached !== undefined) return cached;
  const folder = readFolder(pid);
  const project = folder ? (findProject(vault, folder)?.title ?? (basename(folder) || null)) : null;
  known.set(pid, project);
  return project;
}
