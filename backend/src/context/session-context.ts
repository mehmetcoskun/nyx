import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseMarkdown } from '#src/notes/frontmatter';
import { readNote } from '#src/notes/read-note';
import { listTasks } from '#src/tasks/tasks';
import { MARKDOWN_EXTENSION, ME_FILE, NOTE_FOLDERS, RULES_FILE } from '#src/vault/layout';
import { clip, joinWithinBudget, MAX_CONTEXT_CHARS, withoutTitle } from './context-budget';
import { findProject, isSameProject } from './find-project';
import { USAGE_GUIDE } from './usage-guide';

const MAX_TASKS = 10;
const NOTE_LIMIT = 1500;
const RULE_LIMIT = 600;

function readBody(vault: string, file: string): string {
  const path = join(vault, file);
  return existsSync(path) ? withoutTitle(parseMarkdown(readFileSync(path, 'utf8')).body) : '';
}

function folderNotes(vault: string, type: 'rule' | 'session'): string[] {
  const folder = join(vault, NOTE_FOLDERS[type]);
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((name) => name.endsWith(MARKDOWN_EXTENSION))
    .map((name) => `${NOTE_FOLDERS[type]}/${name}`);
}

function rulesSection(vault: string): string {
  const rules = folderNotes(vault, 'rule').map((path) => {
    const note = readNote(vault, path);
    return `### ${note.title}\n${clip(withoutTitle(note.body), RULE_LIMIT)}`;
  });
  return [readBody(vault, RULES_FILE), ...rules].filter((part) => part.length > 0).join('\n\n');
}

function lastSession(vault: string, project: string | null): string {
  const sessions = folderNotes(vault, 'session')
    .map((path) => readNote(vault, path))
    .filter((note) => !note.isPrivate && (project === null || isSameProject(note.project, project)))
    .sort((left, right) => right.updated.localeCompare(left.updated));
  const latest = sessions[0];
  return latest ? `## Last session (${latest.path})\n${clip(withoutTitle(latest.body), NOTE_LIMIT)}` : '';
}

function tasksSection(vault: string, project: string | null): string {
  const open = listTasks(vault).filter((task) => task.isOpen && (project === null || task.project === null || isSameProject(task.project, project)));
  if (open.length === 0) return '';
  return `## Open tasks\n${open
    .slice(0, MAX_TASKS)
    .map((task) => `- ${task.title} (nyx task done ${task.id})`)
    .join('\n')}`;
}

export function buildSessionContext(vault: string, cwd: string): string {
  const project = findProject(vault, cwd);
  const projectName = project?.title ?? null;
  return joinWithinBudget(
    [
      `# Nyx memory\nVault: ${vault}`,
      `## Rules (always follow)\n${rulesSection(vault)}`,
      `## About the user\n${clip(readBody(vault, ME_FILE), NOTE_LIMIT)}`,
      project ? `## Current project: ${project.title} (${project.path})\n${clip(withoutTitle(project.body), NOTE_LIMIT)}` : '',
      tasksSection(vault, projectName),
      lastSession(vault, projectName),
      USAGE_GUIDE,
    ],
    MAX_CONTEXT_CHARS,
  );
}
