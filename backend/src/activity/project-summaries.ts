import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { clip, withoutTitle } from '#src/context/context-budget';
import { isSameProject } from '#src/context/find-project';
import { parseMarkdown, readText } from '#src/notes/frontmatter';
import type { Note } from '#src/notes/note';
import type { Task } from '#src/tasks/tasks';
import { expandHome } from '#src/text/expand-home';
import type { SessionRecord } from './session-history';

export type ProjectSummary = {
  title: string;
  path: string;
  dir: string | null;
  lastSeen: string | null;
  resume: string | null;
  about: string | null;
  notePath: string;
  openTasks: number;
  notes: number;
};

type Sources = { vault: string; notes: Note[]; tasks: Task[]; sessions: SessionRecord[] };

const RESUME_LENGTH = 200;
const BLANK_LINE = /\n\s*\n/;
const SECTION_SEPARATOR = /\n##\s+[^\n]*\n/;

// Session notes grow by dated sections, so the newest words are in the last one.
function lastSection(note: Note): string | null {
  const sections = withoutTitle(note.body).split(SECTION_SEPARATOR);
  const text = (sections.at(-1) ?? '').trim();
  return text.length > 0 ? clip(text, RESUME_LENGTH) : null;
}

// Many projects have no session note yet; what the project is says more than an empty line.
function firstParagraph(note: Note): string | null {
  const paragraphs = withoutTitle(note.body).split(BLANK_LINE);
  const text = paragraphs.map((paragraph) => paragraph.trim()).find((paragraph) => paragraph.length > 0 && !paragraph.startsWith('#'));
  return text ? clip(text, RESUME_LENGTH) : null;
}

function latest(values: (string | null | undefined)[]): string | null {
  const present = values.filter((value): value is string => typeof value === 'string' && value.length > 0);
  return present.sort((left, right) => left.localeCompare(right)).at(-1) ?? null;
}

function summarize(project: Note, { vault, notes, tasks, sessions }: Sources): ProjectSummary {
  const belongs = (name: string | null): boolean => isSameProject(name, project.title);
  const sessionNotes = notes
    .filter((note) => note.type === 'session' && belongs(note.project))
    .sort((left, right) => left.updated.localeCompare(right.updated));
  const latestNote = sessionNotes.at(-1);
  const projectSessions = sessions.filter((session) => belongs(session.project));
  const claimed = readText(parseMarkdown(readFileSync(join(vault, project.path), 'utf8')).data, 'dir');
  return {
    title: project.title,
    path: project.path,
    // Without a folder in the note, the place the last session ran in is where the work continues.
    dir: claimed ? expandHome(claimed) : projectSessions[0]?.cwd || null,
    lastSeen: latest([...projectSessions.map((session) => session.ended ?? session.started), latestNote?.updated]),
    resume: latestNote ? lastSection(latestNote) : null,
    about: firstParagraph(project),
    notePath: latestNote?.path ?? project.path,
    openTasks: tasks.filter((task) => task.isOpen && belongs(task.project)).length,
    notes: notes.filter((note) => belongs(note.project)).length,
  };
}

// Most recently worked on first; projects never worked on keep their alphabetical place at the end.
export function summarizeProjects(sources: Sources): ProjectSummary[] {
  return sources.notes
    .filter((note) => note.type === 'project')
    .map((project) => summarize(project, sources))
    .sort((left, right) => (right.lastSeen ?? '').localeCompare(left.lastSeen ?? '') || left.title.localeCompare(right.title));
}
