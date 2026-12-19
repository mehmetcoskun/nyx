import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withoutTitle } from '#src/context/context-budget';
import { isSameProject } from '#src/context/find-project';
import { LANGUAGE_NAMES, t } from '#src/locales/translate';
import { parseMarkdown } from '#src/notes/frontmatter';
import type { Note } from '#src/notes/note';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { listTasks } from '#src/tasks/tasks';
import { formatNoteBlock } from '#src/transfer/note-blocks';
import { ME_FILE, RULES_FILE, type NoteType } from '#src/vault/layout';

export type BridgePack = { text: string; included: number; left: number; chars: number };

// Web chats accept large files, but a smaller pack is read more carefully; the most useful notes go in first.
const MAX_PACK_CHARS = 120_000;
const SECTION_ORDER: NoteType[] = ['rule', 'project', 'decision', 'person', 'note', 'source', 'session'];
const RECENT_SESSIONS = 5;

// An untouched starter file says nothing about the person; the vault may have been made in another language.
function fileBody(vault: string, file: string, templateKey: string): string {
  const path = join(vault, file);
  if (!existsSync(path)) return '';
  const body = withoutTitle(parseMarkdown(readFileSync(path, 'utf8')).body).trim();
  const isTemplate = Object.keys(LANGUAGE_NAMES).some((lng) => body === withoutTitle(t(templateKey, { lng })).trim());
  return isTemplate ? '' : body;
}

function noteText(note: Note): string {
  const project = note.project ? ` (${note.project})` : '';
  return `### ${note.title}${project}\n${withoutTitle(note.body).trim()}`;
}

function packNotes(vault: string, project: string | null): Note[] {
  const notes = listMarkdownFiles(vault)
    .map((path) => readNote(vault, path))
    .filter((note) => note.path !== ME_FILE && note.path !== RULES_FILE)
    .filter((note) => !note.isPrivate && note.type !== 'task' && (project === null || note.project === null || isSameProject(note.project, project)));
  const sessions = notes
    .filter((note) => note.type === 'session')
    .sort((left, right) => right.updated.localeCompare(left.updated))
    .slice(0, RECENT_SESSIONS);
  const ordered = SECTION_ORDER.flatMap((type) => (type === 'session' ? sessions : notes.filter((note) => note.type === type)));
  return ordered;
}

function header(): string {
  const example = formatNoteBlock({ type: 'decision', title: t('bridge.exampleTitle'), tags: [], body: t('bridge.exampleBody') });
  return `${t('bridge.intro')}\n\n${example}\n\n${t('bridge.types')}`;
}

// Private notes and tasks never leave the computer; everything else is offered by importance until the budget is spent.
export function buildPack(vault: string, project: string | null): BridgePack {
  const parts = [header()];
  const me = fileBody(vault, ME_FILE, 'templates.me');
  const rules = fileBody(vault, RULES_FILE, 'templates.rules');
  if (me) parts.push(`## ${t('bridge.about')}\n\n${me}`);
  if (rules) parts.push(`## ${t('bridge.rules')}\n\n${rules}`);
  const tasks = listTasks(vault).filter((task) => task.isOpen && (project === null || task.project === null || isSameProject(task.project, project)));
  if (tasks.length > 0)
    parts.push(`## ${t('bridge.tasks')}\n\n${tasks.map((task) => `- ${task.title}${task.project ? ` (${task.project})` : ''}`).join('\n')}`);
  let length = parts.join('\n\n').length;
  let included = 0;
  let left = 0;
  let section: NoteType | null = null;
  for (const note of packNotes(vault, project)) {
    const heading = note.type === section ? '' : `## ${t(`bridge.sections.${note.type}`)}\n\n`;
    const text = `${heading}${noteText(note)}`;
    if (length + text.length > MAX_PACK_CHARS) {
      left += 1;
      continue;
    }
    parts.push(text);
    length += text.length + 2;
    included += 1;
    section = note.type;
  }
  const text = `${parts.join('\n\n')}\n`;
  return { text, included, left, chars: text.length };
}
