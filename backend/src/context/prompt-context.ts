import type { DatabaseSync } from 'node:sqlite';
import { searchNotes, type SearchHit } from '#src/search/search-notes';
import { clip, MAX_CONTEXT_CHARS } from './context-budget';
import { hasCorrectionCue } from './correction-cues';

export type PromptContext = { text: string; delivered: string[]; hits: SearchHit[]; skipped: SearchHit[]; hasCorrection: boolean };

const MAX_HITS = 5;
// Hits already sent earlier in the session are skipped, so a few extra are fetched to fill the list.
const SEARCH_LIMIT = MAX_HITS * 2;
const CORRECTION_HINT =
  'Nyx: this message may correct you or state a lasting preference. If it should hold in later sessions, save it now with nyx save --type rule.';

export function buildPromptContext(database: DatabaseSync, vault: string, prompt: string, delivered: string[]): PromptContext {
  const found = searchNotes(database, vault, prompt, { limit: SEARCH_LIMIT, isPrivateIncluded: false });
  const hits = found.filter((hit) => !delivered.includes(hit.path)).slice(0, MAX_HITS);
  const skipped = found.filter((hit) => delivered.includes(hit.path));
  const lines = hits.map((hit) => `- ${hit.title} (${hit.path})${hit.excerpt ? `: ${hit.excerpt}` : ''}`);
  const sections = lines.length > 0 ? [`Related notes from Nyx (open the file for more):\n${lines.join('\n')}`] : [];
  const hasCorrection = hasCorrectionCue(prompt);
  if (hasCorrection) sections.push(CORRECTION_HINT);
  return { text: clip(sections.join('\n\n'), MAX_CONTEXT_CHARS), delivered: hits.map((hit) => hit.path), hits, skipped, hasCorrection };
}
