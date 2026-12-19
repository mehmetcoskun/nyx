import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { statePath } from '#src/vault/layout';

const INDEX_FILE = 'index.db';
// Raising this rebuilds every existing index from the notes, which stay the source of truth.
const SCHEMA_VERSION = 1;

const SCHEMA = `
  CREATE TABLE notes (
    path TEXT PRIMARY KEY, title TEXT NOT NULL, type TEXT NOT NULL, tags TEXT NOT NULL, project TEXT,
    is_private INTEGER NOT NULL, updated TEXT NOT NULL, mtime REAL NOT NULL, size INTEGER NOT NULL
  );
  CREATE VIRTUAL TABLE notes_fts USING fts5(path UNINDEXED, title, tags, body, tokenize = 'unicode61');
`;

function readVersion(database: DatabaseSync): number {
  const row = database.prepare('PRAGMA user_version').get();
  const version = row?.['user_version'];
  return typeof version === 'number' ? version : 0;
}

export function openIndex(vault: string): DatabaseSync {
  const path = statePath(vault, INDEX_FILE);
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  if (readVersion(database) !== SCHEMA_VERSION) {
    database.exec('DROP TABLE IF EXISTS notes; DROP TABLE IF EXISTS notes_fts;');
    database.exec(SCHEMA);
    database.exec(`PRAGMA user_version = ${String(SCHEMA_VERSION)}`);
  }
  return database;
}
