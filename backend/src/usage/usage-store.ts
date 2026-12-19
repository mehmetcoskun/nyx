import { statSync } from 'node:fs';
import type { DatabaseSync } from 'node:sqlite';
import { openStateDatabase } from '#src/config/state-database';
import { toLocalDay } from '#src/text/dates';
import { statePath } from '#src/vault/layout';
import { findLogFiles, type LogFile } from './agent-logs';
import { parseClaudeLines, type ClaudeState } from './claude-log';
import { parseCodexLines, type CodexState } from './codex-log';
import { readNewLines } from './read-new-lines';
import type { ParsedLines } from './usage-entry';

const USAGE_FILE = 'usage.db';

const SCHEMA = {
  version: 1,
  drop: 'DROP TABLE IF EXISTS files; DROP TABLE IF EXISTS usage; DROP TABLE IF EXISTS prompts;',
  create: `
  CREATE TABLE files (path TEXT PRIMARY KEY, offset INTEGER NOT NULL, state TEXT NOT NULL);
  CREATE TABLE usage (
    file TEXT NOT NULL, client TEXT NOT NULL, session TEXT NOT NULL, cwd TEXT NOT NULL, model TEXT NOT NULL, day TEXT NOT NULL,
    first_time TEXT NOT NULL, input INTEGER NOT NULL, cache_read INTEGER NOT NULL, cache_write INTEGER NOT NULL, output INTEGER NOT NULL,
    PRIMARY KEY (file, session, cwd, model, day)
  );
  CREATE TABLE prompts (file TEXT NOT NULL, client TEXT NOT NULL, session TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL, PRIMARY KEY (file, session, day));
`,
};

const ADD_USAGE = `INSERT INTO usage VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  ON CONFLICT DO UPDATE SET input = input + excluded.input, cache_read = cache_read + excluded.cache_read,
  cache_write = cache_write + excluded.cache_write, output = output + excluded.output, first_time = min(first_time, excluded.first_time)`;
const ADD_PROMPT = 'INSERT INTO prompts VALUES (?, ?, ?, ?, 1) ON CONFLICT DO UPDATE SET count = count + 1';

type FileState = ClaudeState & CodexState;

function emptyState(): FileState {
  return { lastMessageId: '', session: '', cwd: '', model: '' };
}

function readStored(database: DatabaseSync, path: string): { offset: number; state: FileState } {
  const row = database.prepare('SELECT offset, state FROM files WHERE path = ?').get(path);
  const offset = row?.['offset'];
  const state = row?.['state'];
  if (typeof offset !== 'number' || typeof state !== 'string') return { offset: 0, state: emptyState() };
  return { offset, state: { ...emptyState(), ...JSON.parse(state) } };
}

function storeParsed(database: DatabaseSync, file: LogFile, parsed: ParsedLines): void {
  const addUsage = database.prepare(ADD_USAGE);
  // Synthetic replies (errors, interruptions) carry no tokens and would only add an empty model row.
  for (const entry of parsed.entries.filter((item) => item.input + item.cacheRead + item.cacheWrite + item.output > 0)) {
    const day = toLocalDay(new Date(entry.time));
    addUsage.run(file.path, file.client, entry.session, entry.cwd, entry.model, day, entry.time, entry.input, entry.cacheRead, entry.cacheWrite, entry.output);
  }
  const addPrompt = database.prepare(ADD_PROMPT);
  for (const prompt of parsed.prompts) addPrompt.run(file.path, file.client, prompt.session, toLocalDay(new Date(prompt.time)));
}

function syncFile(database: DatabaseSync, file: LogFile): void {
  const size = statSync(file.path).size;
  const stored = readStored(database, file.path);
  // A file that shrank was rewritten, so what was counted from it before no longer holds.
  const isRewritten = size < stored.offset;
  const start = isRewritten ? { offset: 0, state: emptyState() } : stored;
  const { lines, nextOffset } = readNewLines(file.path, start.offset, size);
  if (nextOffset === stored.offset && !isRewritten) return;
  database.exec('BEGIN');
  if (isRewritten) for (const table of ['usage', 'prompts']) database.prepare(`DELETE FROM ${table} WHERE file = ?`).run(file.path);
  const parsed = file.client === 'codex' ? parseCodexLines(lines, start.state) : parseClaudeLines(lines, start.state);
  storeParsed(database, file, parsed);
  database.prepare('INSERT OR REPLACE INTO files VALUES (?, ?, ?)').run(file.path, nextOffset, JSON.stringify(start.state));
  database.exec('COMMIT');
}

export function openUsage(vault: string): DatabaseSync {
  const database = openStateDatabase(statePath(vault, USAGE_FILE), SCHEMA);
  for (const file of findLogFiles()) syncFile(database, file);
  return database;
}
