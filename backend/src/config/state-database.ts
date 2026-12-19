import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type DatabaseSchema = { version: number; drop: string; create: string };

function readVersion(database: DatabaseSync): number {
  const row = database.prepare('PRAGMA user_version').get();
  const version = row?.['user_version'];
  return typeof version === 'number' ? version : 0;
}

// These databases only cache what lives elsewhere, so a schema change simply rebuilds them.
export function openStateDatabase(path: string, schema: DatabaseSchema): DatabaseSync {
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path);
  if (readVersion(database) !== schema.version) {
    database.exec(schema.drop);
    database.exec(schema.create);
    database.exec(`PRAGMA user_version = ${String(schema.version)}`);
  }
  return database;
}
