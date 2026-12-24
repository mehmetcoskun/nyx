import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { basename, join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { withoutTitle } from '#src/context/context-budget';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { notePath, saveNote } from '#src/notes/save-note';
import { updateNote } from '#src/notes/update-note';
import { DEFAULT_STALE_DAYS, findStale } from '#src/review/review-notes';
import { today } from '#src/text/dates';
import { IMPORTED_TAG } from '#src/transfer/import-notes';
import { STATE_DIR, type NoteType } from '#src/vault/layout';
import { listInboxItems, readInboxItem, type InboxKind } from './inbox-items';
import { readIfExists, rememberDecision, type FileMove, type NoteEdit } from './last-decision';

type QueueKind = InboxKind | 'import' | 'stale';
export type QueueItem = {
  id: string;
  kind: QueueKind;
  title: string;
  body: string;
  target: NoteType;
  source: string;
  project: string | null;
  created: string;
};
export type QueueEdit = { title: string; body: string; tags?: string[]; project?: string | null };

const READY = 'ready';

const DISMISSED_DIR = 'dismissed';

function fromNote(vault: string, path: string, kind: QueueKind): QueueItem {
  const note = readNote(vault, path);
  return { id: path, kind, title: note.title, body: withoutTitle(note.body), target: note.type, source: path, project: note.project, created: note.updated };
}

export function listQueue(vault: string): QueueItem[] {
  // Captures still being read or waiting for the media module are not ready to approve yet.
  const drafts: QueueItem[] = listInboxItems(vault)
    .filter((item) => (item.extra['status'] ?? READY) === READY)
    .map((item) => ({
      id: item.path,
      kind: item.kind,
      title: item.title,
      body: item.body,
      target: item.target,
      source: item.source,
      project: item.project,
      created: item.created,
    }));
  const notes = listMarkdownFiles(vault).map((path) => readNote(vault, path));
  const imported = notes.filter((note) => note.tags.includes(IMPORTED_TAG)).map((note) => fromNote(vault, note.path, 'import'));
  const importedPaths = new Set(imported.map((item) => item.id));
  const stale = findStale(notes, DEFAULT_STALE_DAYS)
    .filter((note) => !importedPaths.has(note.path))
    .map((note) => fromNote(vault, note.path, 'stale'));
  return [...drafts, ...imported, ...stale];
}

// Ids come from the browser, so only an item the queue itself lists can be acted on.
function requireItem(vault: string, id: string): QueueItem {
  const item = listQueue(vault).find((entry) => entry.id === id);
  if (!item) throw new NyxError('errors.queueMissing', { id });
  return item;
}

// A dismissed file is moved aside, not deleted, so a wrong click can be undone.
function moveAside(vault: string, path: string): FileMove {
  const folder = join(STATE_DIR, DISMISSED_DIR);
  mkdirSync(join(vault, folder), { recursive: true });
  let target = join(folder, `${today()}-${basename(path)}`);
  for (let copy = 2; existsSync(join(vault, target)); copy += 1) target = join(folder, `${today()}-${copy}-${basename(path)}`);
  renameSync(join(vault, path), join(vault, target));
  return { from: path, to: target };
}

// A captured file travels with its draft, so nothing is left behind in the inbox.
function dismissDraft(vault: string, path: string): FileMove[] {
  const file = readInboxItem(vault, path)?.extra['file'];
  const files = file && existsSync(join(vault, file)) ? [file, path] : [path];
  return files.map((entry) => moveAside(vault, entry));
}

function trackEdit(vault: string, path: string, write: () => void): NoteEdit {
  const before = readIfExists(join(vault, path));
  write();
  return { path, before, after: readIfExists(join(vault, path)) ?? '' };
}

export function approveItem(vault: string, id: string, edit: QueueEdit): string {
  const item = requireItem(vault, id);
  if (item.kind === 'import' || item.kind === 'stale') {
    const change = trackEdit(vault, id, () => updateNote(vault, id, { title: edit.title, body: edit.body, removedTag: IMPORTED_TAG }));
    rememberDecision(vault, { id, moves: [], edits: [change] });
    return id;
  }
  const url = readInboxItem(vault, id)?.extra['url'];
  const body = url ? `${edit.body.trim()}\n\n<${url}>` : edit.body;
  const project = edit.project === undefined ? item.project : edit.project;
  const path = notePath(item.target, edit.title);
  const change = trackEdit(vault, path, () => saveNote(vault, { type: item.target, title: edit.title, body, tags: edit.tags ?? [], project }));
  rememberDecision(vault, { id, moves: dismissDraft(vault, id), edits: [change] });
  return path;
}

export function dismissItem(vault: string, id: string): void {
  const item = requireItem(vault, id);
  const isKeptNote = item.kind === 'import' || item.kind === 'stale';
  rememberDecision(vault, { id, moves: isKeptNote ? [moveAside(vault, id)] : dismissDraft(vault, id), edits: [] });
}
