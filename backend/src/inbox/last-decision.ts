import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { isJsonObject, readJsonObject, readString, writeJsonObject, type JsonObject } from '#src/config/json-file';
import { statePath } from '#src/vault/layout';
import { moveToTrash } from '#src/vault/trash';

// Paths are relative to the vault. A null `before` means the decision created the note.
export type FileMove = { from: string; to: string };
export type NoteEdit = { path: string; before: string | null; after: string };
export type Decision = { id: string; moves: FileMove[]; edits: NoteEdit[] };

const DECISION_FILE = 'last-decision.json';

function readRows(value: unknown): JsonObject[] {
  return Array.isArray(value) ? value.filter(isJsonObject) : [];
}

function readDecision(vault: string): Decision | null {
  const stored = readJsonObject(statePath(vault, DECISION_FILE));
  const id = readString(stored, 'id');
  if (id === null) return null;
  return {
    id,
    moves: readRows(stored['moves']).map((row) => ({ from: readString(row, 'from') ?? '', to: readString(row, 'to') ?? '' })),
    edits: readRows(stored['edits']).map((row) => ({
      path: readString(row, 'path') ?? '',
      before: readString(row, 'before'),
      after: readString(row, 'after') ?? '',
    })),
  };
}

export function readIfExists(path: string): string | null {
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

export function rememberDecision(vault: string, decision: Decision): void {
  writeJsonObject(statePath(vault, DECISION_FILE), decision);
}

// Only the newest decision can be undone, and only while its files are still as the decision left them.
export function undoDecision(vault: string): { id: string } {
  const decision = readDecision(vault);
  if (!decision) throw new NyxError('errors.nothingToUndo');
  const { id, moves, edits } = decision;
  const isUntouched =
    edits.every((edit) => readIfExists(join(vault, edit.path)) === edit.after) &&
    moves.every((move) => existsSync(join(vault, move.to)) && !existsSync(join(vault, move.from)));
  if (!isUntouched) throw new NyxError('errors.undoChanged');
  for (const edit of edits) {
    if (edit.before === null) moveToTrash(vault, edit.path);
    else writeFileSync(join(vault, edit.path), edit.before);
  }
  for (const move of moves) {
    mkdirSync(dirname(join(vault, move.from)), { recursive: true });
    renameSync(join(vault, move.to), join(vault, move.from));
  }
  rmSync(statePath(vault, DECISION_FILE));
  return { id };
}
