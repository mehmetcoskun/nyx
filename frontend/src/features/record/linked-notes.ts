import type { GraphNode, MemoryGraph } from '@/lib/api-types';

const SHOWN_LINKS = 3;

// The project itself is one press of "back" away, so only other notes are offered here.
export function linkedNotes(graph: MemoryGraph | undefined, path: string): GraphNode[] {
  if (!graph) return [];
  const linked = new Set(graph.links.filter((pair) => pair.includes(path)).flat());
  return graph.nodes.filter((node) => linked.has(node.id) && node.id !== path && node.kind !== 'project').slice(0, SHOWN_LINKS);
}
