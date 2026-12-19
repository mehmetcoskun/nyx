import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatMarkdown, parseMarkdown, readText, type Frontmatter } from '#src/notes/frontmatter';
import { today } from '#src/text/dates';
import { slugify } from '#src/text/slugify';
import { DEFAULT_NOTE_TYPE, INBOX_DIR, isNoteType, MARKDOWN_EXTENSION, type NoteType } from '#src/vault/layout';

const INBOX_KINDS = ['rule', 'capture', 'dream'] as const;
export type InboxKind = (typeof INBOX_KINDS)[number];
// Extra keys belong to one kind of draft (a capture's status, link or file); the queue passes them through untouched.
export type InboxDraft = {
  kind: InboxKind;
  title: string;
  body: string;
  target: NoteType;
  source: string;
  project: string | null;
  extra?: Record<string, string>;
};
export type InboxItem = Required<InboxDraft> & { path: string; created: string };
export type InboxChanges = { title?: string; body?: string; project?: string | null; extra?: Record<string, string> };

const HEADING_PATTERN = /^\s*#\s+(.+)\n?/;
const BASE_KEYS = new Set(['kind', 'target', 'source', 'project', 'created']);

function isInboxKind(value: unknown): value is InboxKind {
  return INBOX_KINDS.some((kind) => kind === value);
}

function draftText(title: string, body: string): string {
  return `# ${title}\n\n${body.trim()}\n`;
}

function freePath(vault: string, base: string): string {
  let path = `${INBOX_DIR}/${base}${MARKDOWN_EXTENSION}`;
  for (let copy = 2; existsSync(join(vault, path)); copy += 1) path = `${INBOX_DIR}/${base}-${copy}${MARKDOWN_EXTENSION}`;
  return path;
}

// Rule drafts return null when the same one is already waiting, so a repeated message does not pile up; captures always get a file.
export function addInboxItem(vault: string, draft: InboxDraft): string | null {
  const created = today();
  const base = `${created}-${slugify(draft.title) || draft.kind}`;
  const isRepeat = existsSync(join(vault, INBOX_DIR, `${base}${MARKDOWN_EXTENSION}`));
  if (isRepeat && draft.kind !== 'capture') return null;
  const path = freePath(vault, base);
  mkdirSync(join(vault, INBOX_DIR), { recursive: true });
  const data: Frontmatter = { ...draft.extra, kind: draft.kind, target: draft.target, source: draft.source, project: draft.project ?? '', created };
  writeFileSync(join(vault, path), formatMarkdown(data, draftText(draft.title, draft.body)));
  return path;
}

export function readInboxItem(vault: string, path: string): InboxItem | null {
  const absolute = join(vault, path);
  if (!existsSync(absolute)) return null;
  const { data, body } = parseMarkdown(readFileSync(absolute, 'utf8'));
  const kind = readText(data, 'kind');
  if (!isInboxKind(kind)) return null;
  const target = readText(data, 'target');
  const extra = Object.fromEntries(Object.entries(data).flatMap(([key, value]) => (BASE_KEYS.has(key) || typeof value !== 'string' ? [] : [[key, value]])));
  return {
    path,
    kind,
    title: HEADING_PATTERN.exec(body)?.[1]?.trim() ?? path,
    body: body.replace(HEADING_PATTERN, '').trim(),
    target: isNoteType(target) ? target : DEFAULT_NOTE_TYPE,
    source: readText(data, 'source') ?? '',
    project: readText(data, 'project'),
    created: readText(data, 'created') ?? today(),
    extra,
  };
}

export function updateInboxItem(vault: string, path: string, changes: InboxChanges): void {
  const item = readInboxItem(vault, path);
  if (!item) return;
  const { data } = parseMarkdown(readFileSync(join(vault, path), 'utf8'));
  const project = changes.project === undefined ? (item.project ?? '') : (changes.project ?? '');
  const next: Frontmatter = { ...data, ...changes.extra, project };
  writeFileSync(join(vault, path), formatMarkdown(next, draftText(changes.title ?? item.title, changes.body ?? item.body)));
}

export function listInboxItems(vault: string): InboxItem[] {
  const dir = join(vault, INBOX_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(MARKDOWN_EXTENSION))
    .flatMap((name) => readInboxItem(vault, `${INBOX_DIR}/${name}`) ?? []);
}
