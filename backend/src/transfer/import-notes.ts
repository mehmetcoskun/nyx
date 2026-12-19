import { saveNote, type SavedNote } from '#src/notes/save-note';
import type { NoteBlock } from './note-blocks';

export const IMPORTED_TAG = 'imported';

// Imported text was written by another AI, so every note is tagged and can be found and checked later.
export function importNotes(vault: string, blocks: NoteBlock[]): SavedNote[] {
  return blocks.map((block) => saveNote(vault, { ...block, tags: [...new Set([...block.tags, IMPORTED_TAG])], project: null }));
}
