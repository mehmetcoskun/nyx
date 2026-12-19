import { statSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { foldText } from '#src/text/fold-text';

export type SyncResult = { indexed: number; removed: number; total: number };

type Fingerprint = { mtime: number; size: number };

function readFingerprints(database: DatabaseSync): Map<string, Fingerprint> {
  const rows = database.prepare('SELECT path, mtime, size FROM notes').all();
  const fingerprints = new Map<string, Fingerprint>();
  for (const row of rows) {
    const { path, mtime, size } = row;
    if (typeof path === 'string' && typeof mtime === 'number' && typeof size === 'number') fingerprints.set(path, { mtime, size });
  }
  return fingerprints;
}

function removeNote(database: DatabaseSync, path: string): void {
  database.prepare('DELETE FROM notes WHERE path = ?').run(path);
  database.prepare('DELETE FROM notes_fts WHERE path = ?').run(path);
}

function indexNote(database: DatabaseSync, vault: string, path: string, fingerprint: Fingerprint): void {
  const note = readNote(vault, path);
  removeNote(database, path);
  database
    .prepare('INSERT INTO notes VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(path, note.title, note.type, note.tags.join(','), note.project, note.isPrivate ? 1 : 0, note.updated, fingerprint.mtime, fingerprint.size);
  database
    .prepare('INSERT INTO notes_fts (path, title, tags, body) VALUES (?, ?, ?, ?)')
    .run(path, foldText(note.title), foldText(note.tags.join(' ')), foldText(note.body));
}

// Only notes whose size or modification time changed are read again, so a sync on every prompt stays cheap.
export function syncIndex(database: DatabaseSync, vault: string): SyncResult {
  const known = readFingerprints(database);
  const files = listMarkdownFiles(vault);
  let indexed = 0;
  database.exec('BEGIN');
  for (const path of files) {
    const stats = statSync(join(vault, path));
    const fingerprint = { mtime: stats.mtimeMs, size: stats.size };
    const previous = known.get(path);
    known.delete(path);
    if (previous?.mtime === fingerprint.mtime && previous.size === fingerprint.size) continue;
    indexNote(database, vault, path, fingerprint);
    indexed += 1;
  }
  for (const path of known.keys()) removeNote(database, path);
  database.exec('COMMIT');
  return { indexed, removed: known.size, total: files.length };
}
