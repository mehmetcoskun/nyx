import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatMarkdown, parseMarkdown, readText } from '#src/notes/frontmatter';
import { today } from '#src/text/dates';
import { slugify } from '#src/text/slugify';
import { DEFAULT_NOTE_TYPE, INBOX_DIR, isNoteType, MARKDOWN_EXTENSION, type NoteType } from '#src/vault/layout';

const INBOX_KINDS = ['rule', 'capture', 'dream'] as const;
export type InboxKind = (typeof INBOX_KINDS)[number];
export type InboxDraft = { kind: InboxKind; title: string; body: string; target: NoteType; source: string; project: string | null };
export type InboxItem = InboxDraft & { path: string; created: string };

const HEADING_PATTERN = /^\s*#\s+(.+)\n?/;

function isInboxKind(value: unknown): value is InboxKind {
  return INBOX_KINDS.some((kind) => kind === value);
}

// Returns null when the same draft is already waiting, so a repeated message does not pile up.
export function addInboxItem(vault: string, draft: InboxDraft): string | null {
  const created = today();
  const path = `${INBOX_DIR}/${created}-${slugify(draft.title) || draft.kind}${MARKDOWN_EXTENSION}`;
  const absolute = join(vault, path);
  if (existsSync(absolute)) return null;
  mkdirSync(join(vault, INBOX_DIR), { recursive: true });
  const data = { kind: draft.kind, target: draft.target, source: draft.source, project: draft.project ?? '', created };
  writeFileSync(absolute, formatMarkdown(data, `# ${draft.title}\n\n${draft.body.trim()}\n`));
  return path;
}

function readInboxItem(vault: string, path: string): InboxItem | null {
  const { data, body } = parseMarkdown(readFileSync(join(vault, path), 'utf8'));
  const kind = readText(data, 'kind');
  if (!isInboxKind(kind)) return null;
  const target = readText(data, 'target');
  const heading = HEADING_PATTERN.exec(body);
  return {
    path,
    kind,
    title: heading?.[1]?.trim() ?? path,
    body: body.replace(HEADING_PATTERN, '').trim(),
    target: isNoteType(target) ? target : DEFAULT_NOTE_TYPE,
    source: readText(data, 'source') ?? '',
    project: readText(data, 'project'),
    created: readText(data, 'created') ?? today(),
  };
}

export function listInboxItems(vault: string): InboxItem[] {
  const dir = join(vault, INBOX_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(MARKDOWN_EXTENSION))
    .flatMap((name) => readInboxItem(vault, `${INBOX_DIR}/${name}`) ?? []);
}
