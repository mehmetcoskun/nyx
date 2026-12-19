import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { basename, join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { withoutTitle } from '#src/context/context-budget';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { saveNote } from '#src/notes/save-note';
import { updateNote } from '#src/notes/update-note';
import { DEFAULT_STALE_DAYS, findStale } from '#src/review/review-notes';
import { today } from '#src/text/dates';
import { IMPORTED_TAG } from '#src/transfer/import-notes';
import { statePath, type NoteType } from '#src/vault/layout';
import { listInboxItems, type InboxKind } from './inbox-items';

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
export type QueueEdit = { title: string; body: string };

const DISMISSED_DIR = 'dismissed';

function fromNote(vault: string, path: string, kind: QueueKind): QueueItem {
  const note = readNote(vault, path);
  return { id: path, kind, title: note.title, body: withoutTitle(note.body), target: note.type, source: path, project: note.project, created: note.updated };
}

export function listQueue(vault: string): QueueItem[] {
  const drafts: QueueItem[] = listInboxItems(vault).map(({ path, ...item }) => ({ ...item, id: path }));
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

// A dismissed file is moved aside, not deleted, so a wrong click can be undone by hand.
function moveAside(vault: string, path: string): void {
  const folder = statePath(vault, DISMISSED_DIR);
  mkdirSync(folder, { recursive: true });
  let target = join(folder, `${today()}-${basename(path)}`);
  for (let copy = 2; existsSync(target); copy += 1) target = join(folder, `${today()}-${copy}-${basename(path)}`);
  renameSync(join(vault, path), target);
}

export function approveItem(vault: string, id: string, edit: QueueEdit): string {
  const item = requireItem(vault, id);
  if (item.kind === 'import' || item.kind === 'stale') {
    updateNote(vault, id, { title: edit.title, body: edit.body, removedTag: IMPORTED_TAG });
    return id;
  }
  const saved = saveNote(vault, { type: item.target, title: edit.title, body: edit.body, tags: [], project: item.project });
  moveAside(vault, id);
  return saved.path;
}

export function dismissItem(vault: string, id: string): void {
  moveAside(vault, requireItem(vault, id).id);
}
