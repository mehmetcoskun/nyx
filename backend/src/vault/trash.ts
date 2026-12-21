import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { basename, join } from 'node:path';
import { today } from '#src/text/dates';

export const TRASH_DIR = '.trash';

// Deleting moves things here instead of erasing them, so a wrong click can be undone from Finder.
export function moveToTrash(vault: string, path: string): string {
  const folder = join(vault, TRASH_DIR);
  mkdirSync(folder, { recursive: true });
  const name = basename(path);
  let target = join(folder, `${today()}-${name}`);
  for (let copy = 2; existsSync(target); copy += 1) target = join(folder, `${today()}-${copy}-${name}`);
  renameSync(join(vault, path), target);
  return target;
}
