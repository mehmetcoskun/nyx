import { lastDream, type DreamResult } from '#src/dream/run-dream';
import { listQueue, type QueueItem } from '#src/inbox/approval-queue';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { hasOpenRouter } from '#src/openrouter/openrouter-client';
import { listTasks } from '#src/tasks/tasks';
import { DAY_MS, today } from '#src/text/dates';
import { readLastDelivery, type LastDelivery } from './last-delivery';
import { summarizeProjects, type ProjectSummary } from './project-summaries';
import { listSessions, type SessionRecord } from './session-history';

export type Overview = {
  queue: QueueItem[];
  openTasks: number;
  taskProjects: number;
  totalNotes: number;
  savedToday: Record<string, number>;
  recentSessions: SessionRecord[];
  lastDelivery: LastDelivery | null;
  projects: ProjectSummary[];
  lastDream: DreamResult | null;
  canDream: boolean;
};

// Two days covers "today" in every time zone; the browser picks its own local day from these.
const RECENT_WINDOW_MS = 2 * DAY_MS;

export function buildOverview(vault: string): Overview {
  const notes = listMarkdownFiles(vault).map((path) => readNote(vault, path));
  const tasks = listTasks(vault);
  const sessions = listSessions(vault);
  const openTasks = tasks.filter((task) => task.isOpen);
  const date = today();
  const savedToday: Record<string, number> = {};
  for (const note of notes.filter((entry) => entry.updated === date)) savedToday[note.type] = (savedToday[note.type] ?? 0) + 1;
  const since = Date.now() - RECENT_WINDOW_MS;
  return {
    queue: listQueue(vault),
    openTasks: openTasks.length,
    taskProjects: new Set(openTasks.map((task) => task.project).filter((project) => project !== null)).size,
    totalNotes: notes.length,
    savedToday,
    recentSessions: sessions.filter((session) => Date.parse(session.started) >= since),
    lastDelivery: readLastDelivery(vault),
    lastDream: lastDream(vault),
    canDream: hasOpenRouter(),
    projects: summarizeProjects({ vault, notes, tasks, sessions }),
  };
}
