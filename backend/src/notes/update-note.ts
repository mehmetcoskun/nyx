import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { today } from '#src/text/dates';
import { formatMarkdown, parseMarkdown, type Frontmatter } from './frontmatter';
import { listMarkdownFiles } from './note-files';
import { readNote } from './read-note';

export type NoteChanges = { title?: string; body?: string; isPrivate?: boolean; removedTag?: string; forbid?: string; forbidIn?: string };

const PRIVATE_KEY = 'private';
const TAGS_KEY = 'tags';
const FORBID_KEY = 'forbid';
const FORBID_IN_KEY = 'forbidIn';

function setOrDrop(data: Frontmatter, key: string, value: string): void {
  if (value.length > 0) data[key] = value;
  else delete data[key];
}

// Paths come from the browser, so only a note Nyx itself lists can be written.
export function requireNotePath(vault: string, path: string): void {
  if (!listMarkdownFiles(vault).includes(path)) throw new NyxError('errors.noteMissing', { path });
}

export function updateNote(vault: string, path: string, changes: NoteChanges): void {
  requireNotePath(vault, path);
  const absolute = join(vault, path);
  const current = readNote(vault, path);
  const { data, body } = parseMarkdown(readFileSync(absolute, 'utf8'));
  const next: Frontmatter = { ...data, updated: today() };
  if (changes.title !== undefined && typeof data['title'] === 'string') next['title'] = changes.title;
  if (changes.isPrivate === true) next[PRIVATE_KEY] = 'true';
  if (changes.isPrivate === false) delete next[PRIVATE_KEY];
  if (changes.forbid !== undefined) setOrDrop(next, FORBID_KEY, changes.forbid);
  if (changes.forbidIn !== undefined) setOrDrop(next, FORBID_IN_KEY, changes.forbid ? changes.forbidIn : '');
  if (changes.removedTag !== undefined) next[TAGS_KEY] = current.tags.filter((tag) => tag !== changes.removedTag);
  const title = changes.title ?? current.title;
  const nextBody = changes.body === undefined ? body : `# ${title}\n\n${changes.body.trim()}\n`;
  writeFileSync(absolute, formatMarkdown(next, nextBody));
}
