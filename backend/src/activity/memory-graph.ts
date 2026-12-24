import { isSameProject } from '#src/context/find-project';
import { listQueue } from '#src/inbox/approval-queue';
import type { Note } from '#src/notes/note';
import { listMarkdownFiles } from '#src/notes/note-files';
import { linkTargets, noteNames } from '#src/notes/note-links';
import { readNote } from '#src/notes/read-note';
import { listTasks } from '#src/tasks/tasks';
import { slugify } from '#src/text/slugify';
import type { NoteType } from '#src/vault/layout';

type GraphNode = { id: string; kind: NoteType; title: string; project: string | null; updated: string; isPending: boolean; isDone: boolean };
export type MemoryGraph = { nodes: GraphNode[]; links: [string, string][] };

// Links have no direction here, so the same pair written in both notes counts once.
function uniquePairs(pairs: [string, string][]): [string, string][] {
  const seen = new Map<string, [string, string]>();
  for (const [left, right] of pairs) if (left !== right) seen.set([left, right].sort().join('\n'), [left, right]);
  return [...seen.values()];
}

export function buildGraph(vault: string): MemoryGraph {
  const notes = listMarkdownFiles(vault).map((path) => readNote(vault, path));
  const projects = notes.filter((note) => note.type === 'project');
  const pathByName = new Map(notes.flatMap((note) => noteNames(note).map((name): [string, string] => [name, note.path])));
  const doneTasks = new Set(listTasks(vault).flatMap((task) => (task.isOpen ? [] : [task.id])));
  const queue = listQueue(vault);
  const waiting = new Set(queue.map((item) => item.id));
  const projectOf = (name: string | null) => projects.find((project) => isSameProject(project.title, name));

  const toNode = (note: Note): GraphNode => ({
    id: note.path,
    kind: note.type,
    title: note.title,
    project: note.type === 'project' ? note.title : (projectOf(note.project)?.title ?? null),
    updated: note.updated,
    isPending: waiting.has(note.path),
    isDone: note.type === 'task' && noteNames(note).some((name) => doneTasks.has(name)),
  });
  const known = new Set(notes.map((note) => note.path));
  const drafts = queue
    .filter((item) => !known.has(item.id))
    .map((item) => ({
      id: item.id,
      kind: item.target,
      title: item.title,
      project: projectOf(item.project)?.title ?? null,
      updated: item.created,
      isPending: true,
      isDone: false,
    }));
  const links = notes.flatMap((note) => {
    const targets = linkTargets(note).flatMap((target) => pathByName.get(slugify(target)) ?? []);
    const home = projectOf(note.project)?.path;
    return [...targets, ...(home ? [home] : [])].map((target): [string, string] => [note.path, target]);
  });
  return { nodes: [...notes.map(toNode), ...drafts], links: uniquePairs(links) };
}
