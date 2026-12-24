import { slugify } from '#src/text/slugify';
import { MARKDOWN_EXTENSION } from '#src/vault/layout';
import type { Note } from './note';

const LINK_PATTERN = /\[\[([^\]|#]+)/g;

export function linkTargets(note: Note): string[] {
  return [...note.body.matchAll(LINK_PATTERN)].map((match) => match[1]?.trim() ?? '');
}

// A link may use the title or the file name, so a note answers to both.
export function noteNames(note: Note): string[] {
  return [slugify(note.title), slugify(note.path.split('/').pop()?.replace(MARKDOWN_EXTENSION, '') ?? '')];
}
