import type { Note } from '#src/notes/note';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { DAY_MS } from '#src/text/dates';
import { foldText } from '#src/text/fold-text';
import { slugify } from '#src/text/slugify';
import { MARKDOWN_EXTENSION } from '#src/vault/layout';

export type ReviewReport = { stale: Note[]; empty: Note[]; duplicates: [Note, Note][]; brokenLinks: { note: Note; target: string }[] };

export const DEFAULT_STALE_DAYS = 180;
const MIN_BODY_LENGTH = 8;
const DUPLICATE_OVERLAP = 0.8;
const LONG_LIVED_TYPES = new Set(['decision', 'rule', 'project', 'person']);
const LINK_PATTERN = /\[\[([^\]|#]+)/g;

function words(title: string): Set<string> {
  return new Set(
    foldText(title)
      .split(/[^a-z0-9]+/)
      .filter((word) => word.length > 1),
  );
}

function overlap(left: Set<string>, right: Set<string>): number {
  const shared = [...left].filter((word) => right.has(word)).length;
  const union = new Set([...left, ...right]).size;
  return union === 0 ? 0 : shared / union;
}

function findDuplicates(notes: Note[]): [Note, Note][] {
  const pairs: [Note, Note][] = [];
  const titled = notes.map((note) => ({ note, words: words(note.title) }));
  titled.forEach((left, index) => {
    for (const right of titled.slice(index + 1)) {
      if (left.note.type === right.note.type && overlap(left.words, right.words) >= DUPLICATE_OVERLAP) pairs.push([left.note, right.note]);
    }
  });
  return pairs;
}

function findBrokenLinks(notes: Note[]): ReviewReport['brokenLinks'] {
  const known = new Set(notes.flatMap((note) => [slugify(note.title), slugify(note.path.split('/').pop()?.replace(MARKDOWN_EXTENSION, '') ?? '')]));
  return notes.flatMap((note) =>
    [...note.body.matchAll(LINK_PATTERN)].map((match) => ({ note, target: match[1]?.trim() ?? '' })).filter((link) => !known.has(slugify(link.target))),
  );
}

export function findStale(notes: Note[], staleDays: number): Note[] {
  const cutoff = Date.now() - staleDays * DAY_MS;
  return notes.filter((note) => LONG_LIVED_TYPES.has(note.type) && Date.parse(note.updated) < cutoff);
}

// Read only: the report lists what to look at, and changes are made by the user or the agent after asking.
export function reviewNotes(vault: string, staleDays: number): ReviewReport {
  const notes = listMarkdownFiles(vault).map((path) => readNote(vault, path));
  return {
    stale: findStale(notes, staleDays),
    empty: notes.filter((note) => note.body.replace(/^\s*#.*$/m, '').trim().length < MIN_BODY_LENGTH),
    duplicates: findDuplicates(notes),
    brokenLinks: findBrokenLinks(notes),
  };
}
