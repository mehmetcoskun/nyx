import { readNote } from '#src/notes/read-note';
import { openIndex } from '#src/search/index-database';
import { searchNotes } from '#src/search/search-notes';
import { syncIndex } from '#src/search/sync-index';

const SAMPLE_CHARS = 400;
const HITS = 5;

// The project most of the closest notes belong to; no guess when the notes do not agree on one.
export function guessProject(vault: string, text: string): string | null {
  if (text.trim().length === 0) return null;
  const database = openIndex(vault);
  syncIndex(database, vault);
  const hits = searchNotes(database, vault, text.slice(0, SAMPLE_CHARS), { limit: HITS, isPrivateIncluded: false });
  database.close();
  const counts = new Map<string, number>();
  for (const hit of hits) {
    const project = readNote(vault, hit.path).project;
    if (project) counts.set(project, (counts.get(project) ?? 0) + 1);
  }
  const [best] = [...counts.entries()].sort((left, right) => right[1] - left[1]);
  return best && best[1] > 1 ? best[0] : null;
}
