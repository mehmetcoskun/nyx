import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { MARKDOWN_EXTENSION, SKIPPED_DIRS } from '#src/vault/layout';

function walk(root: string, dir: string, found: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory() && !SKIPPED_DIRS.has(entry.name)) walk(root, path, found);
    if (entry.isFile() && entry.name.endsWith(MARKDOWN_EXTENSION)) found.push(relative(root, path));
  }
}

export function listMarkdownFiles(vault: string): string[] {
  const found: string[] = [];
  walk(vault, vault, found);
  return found.sort();
}
