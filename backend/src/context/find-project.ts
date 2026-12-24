import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseMarkdown, readText } from '#src/notes/frontmatter';
import type { Note } from '#src/notes/note';
import { readNote } from '#src/notes/read-note';
import { expandHome } from '#src/text/expand-home';
import { slugify } from '#src/text/slugify';
import { MARKDOWN_EXTENSION, NOTE_FOLDERS } from '#src/vault/layout';

// Comparing through relative() ignores letter case on Windows, where agents may send c:\ for C:\.
function isInside(folder: string, path: string): boolean {
  const steps = relative(folder, path);
  return !isAbsolute(steps) && steps.split(sep)[0] !== '..';
}

// A project note claims a folder with `dir:`; without one, the folder name is matched against the note's file name.
export function findProject(vault: string, cwd: string): Note | null {
  const folder = join(vault, NOTE_FOLDERS.project);
  if (!existsSync(folder)) return null;
  const workingDir = resolve(cwd);
  const folderSlug = slugify(basename(workingDir));
  const names = readdirSync(folder).filter((name) => name.endsWith(MARKDOWN_EXTENSION));
  const claimed = names.find((name) => {
    const dir = readText(parseMarkdown(readFileSync(join(folder, name), 'utf8')).data, 'dir');
    return dir !== null && isInside(resolve(expandHome(dir)), workingDir);
  });
  const match = claimed ?? names.find((name) => name === `${folderSlug}${MARKDOWN_EXTENSION}`);
  return match ? readNote(vault, `${NOTE_FOLDERS.project}/${match}`) : null;
}

export function isSameProject(left: string | null, right: string | null): boolean {
  return left !== null && right !== null && slugify(left) === slugify(right);
}
