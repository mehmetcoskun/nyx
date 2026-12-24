import type { GraphNode, MemoryGraph } from '@/lib/api-types';

export function projectNotes(graph: MemoryGraph | undefined, project: string): GraphNode[] {
  const notes = graph?.nodes.filter((node) => node.project === project && node.kind !== 'project' && !node.isPending) ?? [];
  return notes.sort((left, right) => right.updated.localeCompare(left.updated));
}

// What an agent has at hand in a project: its own notes, whatever they link to, and the rules that hold everywhere.
export function projectMemory(graph: MemoryGraph, project: string): string[] {
  const own = new Set(graph.nodes.filter((node) => node.project === project).map((node) => node.id));
  const linked = graph.links.flatMap(([left, right]) => (own.has(left) || own.has(right) ? [left, right] : []));
  const rules = graph.nodes.filter((node) => node.kind === 'rule' && node.project === null && !node.isPending).map((node) => node.id);
  return [...new Set([...own, ...linked, ...rules])];
}
