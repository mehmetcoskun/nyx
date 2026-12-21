import { withoutTitle } from '#src/context/context-budget';
import { isSameProject } from '#src/context/find-project';
import { t } from '#src/locales/translate';
import type { Note } from '#src/notes/note';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { listTasks } from '#src/tasks/tasks';
import { foldText } from '#src/text/fold-text';
import { formatNoteBlock } from '#src/transfer/note-blocks';
import { ME_FILE, RULES_FILE, type NoteType } from '#src/vault/layout';
import { ownText } from '#src/vault/own-text';

export type BridgePack = { text: string; included: number; left: number; chars: number };

// Web chats accept large files, but a smaller pack is read more carefully; the most useful notes go in first.
const MAX_PACK_CHARS = 120_000;
const SECTION_ORDER: NoteType[] = ['rule', 'project', 'decision', 'person', 'note', 'source', 'session'];
const RECENT_SESSIONS = 5;
const GENERAL_TYPES = new Set<NoteType>(['rule', 'decision']);

function mentions(note: Note, project: string): boolean {
  return foldText(note.body).includes(foldText(`[[${project}]]`));
}

// With a project picked, only its own notes, general rules and notes that link to it go in.
function isForProject(note: Note, project: string | null): boolean {
  if (project === null) return true;
  if (note.type === 'project') return isSameProject(note.title, project) || isSameProject(note.project, project);
  if (note.project !== null) return isSameProject(note.project, project);
  return GENERAL_TYPES.has(note.type) || mentions(note, project);
}

function noteText(note: Note): string {
  const project = note.project ? ` (${note.project})` : '';
  return `### ${note.title}${project}\n${withoutTitle(note.body).trim()}`;
}

function packNotes(vault: string, project: string | null): Note[] {
  const notes = listMarkdownFiles(vault)
    .map((path) => readNote(vault, path))
    .filter((note) => note.path !== ME_FILE && note.path !== RULES_FILE)
    .filter((note) => !note.isPrivate && note.type !== 'task' && isForProject(note, project));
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
  const me = ownText(vault, ME_FILE, 'templates.me');
  const rules = ownText(vault, RULES_FILE, 'templates.rules');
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
