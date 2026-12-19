import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { toDateString } from '#src/text/dates';
import { isNoteType, MARKDOWN_EXTENSION, NOTE_FOLDERS, type NoteType } from '#src/vault/layout';
import { parseMarkdown, readList, readText } from './frontmatter';
import type { Note } from './note';

const HEADING_PATTERN = /^#\s+(.+)$/m;
const PRIVATE_VALUE = 'true';

function typeFromFolder(path: string): NoteType {
  const folder = path.split('/')[0];
  const match = Object.entries(NOTE_FOLDERS).find(([, name]) => name === folder);
  return match && isNoteType(match[0]) ? match[0] : 'note';
}

export function readNote(vault: string, path: string): Note {
  const absolute = join(vault, path);
  const { data, body } = parseMarkdown(readFileSync(absolute, 'utf8'));
  const declaredType = readText(data, 'type');
  const heading = HEADING_PATTERN.exec(body)?.[1];
  return {
    path,
    title: readText(data, 'title') ?? heading?.trim() ?? basename(path, MARKDOWN_EXTENSION),
    type: isNoteType(declaredType) ? declaredType : typeFromFolder(path),
    tags: readList(data, 'tags'),
    project: readText(data, 'project'),
    isPrivate: readText(data, 'private') === PRIVATE_VALUE,
    updated: readText(data, 'updated') ?? toDateString(statSync(absolute).mtime),
    body,
  };
}
