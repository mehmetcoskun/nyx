import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { today } from '#src/text/dates';
import { slugify } from '#src/text/slugify';
import { MARKDOWN_EXTENSION, NOTE_FOLDERS, type NoteType } from '#src/vault/layout';
import { formatMarkdown, parseMarkdown, type Frontmatter } from './frontmatter';

export type NoteInput = { type: NoteType; title: string; body: string; tags: string[]; project: string | null; extra?: Frontmatter };
export type SavedNote = { path: string; isNew: boolean };

export function notePath(type: NoteType, title: string): string {
  const slug = slugify(title);
  if (slug.length === 0) throw new NyxError('errors.emptyTitle');
  return `${NOTE_FOLDERS[type]}/${slug}${MARKDOWN_EXTENSION}`;
}

function newNote(input: NoteInput, date: string): string {
  const data: Frontmatter = { type: input.type, tags: input.tags, project: input.project ?? '', ...input.extra, created: date, updated: date };
  return formatMarkdown(data, `# ${input.title}\n\n${input.body.trim()}\n`);
}

// Saving to a note that already exists adds a dated section, so earlier knowledge is never overwritten.
function appendToNote(existing: string, input: NoteInput, date: string): string {
  const { data, body } = parseMarkdown(existing);
  const tags = [...new Set([...(Array.isArray(data['tags']) ? data['tags'] : []), ...input.tags])];
  const updatedData: Frontmatter = { ...data, ...input.extra, tags, updated: date };
  return formatMarkdown(updatedData, `${body.trimEnd()}\n\n## ${date}\n\n${input.body.trim()}\n`);
}

export function saveNote(vault: string, input: NoteInput): SavedNote {
  const path = notePath(input.type, input.title);
  const absolute = join(vault, path);
  const date = today();
  const isNew = !existsSync(absolute);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, isNew ? newNote(input, date) : appendToNote(readFileSync(absolute, 'utf8'), input, date));
  return { path, isNew };
}
