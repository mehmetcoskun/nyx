import type { DatabaseSync } from 'node:sqlite';
import { openStateDatabase } from '#src/config/state-database';
import { statePath } from '#src/vault/layout';

const INDEX_FILE = 'index.db';

const SCHEMA = {
  // Raising this rebuilds every existing index from the notes, which stay the source of truth.
  version: 1,
  drop: 'DROP TABLE IF EXISTS notes; DROP TABLE IF EXISTS notes_fts;',
  create: `
  CREATE TABLE notes (
    path TEXT PRIMARY KEY, title TEXT NOT NULL, type TEXT NOT NULL, tags TEXT NOT NULL, project TEXT,
    is_private INTEGER NOT NULL, updated TEXT NOT NULL, mtime REAL NOT NULL, size INTEGER NOT NULL
  );
  CREATE VIRTUAL TABLE notes_fts USING fts5(path UNINDEXED, title, tags, body, tokenize = 'unicode61');
`,
};

export function openIndex(vault: string): DatabaseSync {
  return openStateDatabase(statePath(vault, INDEX_FILE), SCHEMA);
}
