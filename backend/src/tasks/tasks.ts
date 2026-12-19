import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { formatMarkdown, parseMarkdown, readText } from '#src/notes/frontmatter';
import { readNote } from '#src/notes/read-note';
import { today } from '#src/text/dates';
import { slugify } from '#src/text/slugify';
import { MARKDOWN_EXTENSION, NOTE_FOLDERS } from '#src/vault/layout';

export type Task = { id: string; title: string; project: string | null; isOpen: boolean; created: string };

const TASKS_DIR = NOTE_FOLDERS.task;
const OPEN = 'open';
const DONE = 'done';

function taskFile(vault: string, id: string): string {
  return join(vault, TASKS_DIR, `${id}${MARKDOWN_EXTENSION}`);
}

export function addTask(vault: string, title: string, project: string | null): Task {
  const id = slugify(title);
  if (id.length === 0) throw new NyxError('errors.emptyTitle');
  if (existsSync(taskFile(vault, id))) throw new NyxError('errors.taskExists', { id });
  const created = today();
  mkdirSync(join(vault, TASKS_DIR), { recursive: true });
  writeFileSync(taskFile(vault, id), formatMarkdown({ type: 'task', status: OPEN, project: project ?? '', created }, `# ${title}\n`));
  return { id, title, project, isOpen: true, created };
}

export function listTasks(vault: string): Task[] {
  const dir = join(vault, TASKS_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(MARKDOWN_EXTENSION))
    .map((name) => {
      const path = `${TASKS_DIR}/${name}`;
      const note = readNote(vault, path);
      const { data } = parseMarkdown(readFileSync(join(vault, path), 'utf8'));
      const id = name.slice(0, -MARKDOWN_EXTENSION.length);
      return { id, title: note.title, project: note.project, isOpen: readText(data, 'status') !== DONE, created: readText(data, 'created') ?? note.updated };
    });
}

function setStatus(vault: string, id: string, isOpen: boolean): void {
  const file = taskFile(vault, id);
  if (!existsSync(file)) throw new NyxError('errors.taskMissing', { id });
  const { data, body } = parseMarkdown(readFileSync(file, 'utf8'));
  const rest = { ...data };
  delete rest['completed'];
  writeFileSync(file, formatMarkdown(isOpen ? { ...rest, status: OPEN } : { ...rest, status: DONE, completed: today() }, body));
}

export function completeTask(vault: string, id: string): void {
  setStatus(vault, id, false);
}

export function reopenTask(vault: string, id: string): void {
  setStatus(vault, id, true);
}
