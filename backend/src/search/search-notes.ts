import type { DatabaseSync } from 'node:sqlite';
import { readNote } from '#src/notes/read-note';
import { foldText } from '#src/text/fold-text';
import { extractTerms, stemTerm, toMatchExpression } from './query-terms';

export type SearchHit = { path: string; title: string; type: string; excerpt: string };
export type SearchOptions = { limit: number; isPrivateIncluded: boolean };

const EXCERPT_LENGTH = 240;
// bm25 weights per column: path, title, tags, body. A hit in the title says more than one in the body.
const RANKING = 'bm25(notes_fts, 0, 5, 3, 1)';

function excerptOf(body: string, stems: string[]): string {
  const lines = body.split('\n').filter((line) => line.trim().length > 0 && !line.startsWith('#'));
  const match = lines.find((line) => stems.some((stem) => foldText(line).includes(stem))) ?? lines[0] ?? '';
  return match.trim().slice(0, EXCERPT_LENGTH);
}

function readPaths(database: DatabaseSync, expression: string, options: SearchOptions): string[] {
  const privacy = options.isPrivateIncluded ? '' : 'AND notes.is_private = 0';
  const sql = `SELECT notes_fts.path AS path FROM notes_fts JOIN notes ON notes.path = notes_fts.path
    WHERE notes_fts MATCH ? ${privacy} ORDER BY ${RANKING} LIMIT ?`;
  return database
    .prepare(sql)
    .all(expression, options.limit)
    .map((row) => row['path'])
    .filter((path) => typeof path === 'string');
}

export function searchNotes(database: DatabaseSync, vault: string, query: string, options: SearchOptions): SearchHit[] {
  const terms = extractTerms(query);
  if (terms.length === 0) return [];
  const stems = terms.map(stemTerm);
  return readPaths(database, toMatchExpression(terms), options).map((path) => {
    const note = readNote(vault, path);
    return { path, title: note.title, type: note.type, excerpt: excerptOf(note.body, stems) };
  });
}
