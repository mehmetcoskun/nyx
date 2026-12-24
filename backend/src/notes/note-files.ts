import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { MARKDOWN_EXTENSION, SKIPPED_DIRS } from '#src/vault/layout';

// Note paths are ids shared with the index, the browser and saved files, so they use forward slashes on Windows too.
function notePath(root: string, path: string): string {
  return relative(root, path).split(sep).join('/');
}

function walk(root: string, dir: string, found: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory() && !SKIPPED_DIRS.has(entry.name)) walk(root, path, found);
    if (entry.isFile() && entry.name.endsWith(MARKDOWN_EXTENSION)) found.push(notePath(root, path));
  }
}

export function listMarkdownFiles(vault: string): string[] {
  const found: string[] = [];
  walk(vault, vault, found);
  return found.sort();
}
