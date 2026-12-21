import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { withoutTitle } from '#src/context/context-budget';
import { checkPattern } from '#src/evidence/rule-checks';
import { parseMarkdown, readText } from '#src/notes/frontmatter';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { requireNotePath, updateNote } from '#src/notes/update-note';
import { openIndex } from '#src/search/index-database';
import { searchNotes } from '#src/search/search-notes';
import { syncIndex } from '#src/search/sync-index';
import { ME_FILE, RULES_FILE } from '#src/vault/layout';
import { moveToTrash } from '#src/vault/trash';

export type NoteRow = { path: string; title: string; type: string; project: string | null; updated: string; isPrivate: boolean };
export type NoteDetail = NoteRow & { tags: string[]; body: string; forbid: string; forbidIn: string };
export type NoteEdit = { path: string; title: string; body: string; isPrivate: boolean; forbid?: string; forbidIn?: string };

const SEARCH_LIMIT = 200;

function toRow(vault: string, path: string): NoteRow {
  const { title, type, project, updated, isPrivate } = readNote(vault, path);
  return { path, title, type, project, updated, isPrivate };
}

// The owner sees private notes too; privacy only keeps them away from agents.
export function listNotes(vault: string, query: string): NoteRow[] {
  if (query.trim().length === 0) {
    return listMarkdownFiles(vault)
      .map((path) => toRow(vault, path))
      .sort((left, right) => right.updated.localeCompare(left.updated));
  }
  const database = openIndex(vault);
  syncIndex(database, vault);
  const hits = searchNotes(database, vault, query, { limit: SEARCH_LIMIT, isPrivateIncluded: true });
  database.close();
  return hits.map((hit) => toRow(vault, hit.path));
}

export function getNote(vault: string, path: string): NoteDetail {
  requireNotePath(vault, path);
  const note = readNote(vault, path);
  const { data } = parseMarkdown(readFileSync(join(vault, path), 'utf8'));
  return {
    ...toRow(vault, path),
    tags: note.tags,
    body: withoutTitle(note.body),
    forbid: readText(data, 'forbid') ?? '',
    forbidIn: readText(data, 'forbidIn') ?? 'any',
  };
}

export function editNote(vault: string, edit: NoteEdit): NoteDetail {
  if (edit.forbid) checkPattern(edit.forbid);
  updateNote(vault, edit.path, { title: edit.title, body: edit.body, isPrivate: edit.isPrivate, forbid: edit.forbid, forbidIn: edit.forbidIn });
  return getNote(vault, edit.path);
}

// The profile and the rules file hold the session context together, so they can be emptied but not deleted.
export function deleteNote(vault: string, path: string): { isDone: boolean } {
  requireNotePath(vault, path);
  if (path === ME_FILE || path === RULES_FILE) throw new NyxError('errors.noteKept', { path });
  moveToTrash(vault, path);
  const database = openIndex(vault);
  syncIndex(database, vault);
  database.close();
  return { isDone: true };
}
