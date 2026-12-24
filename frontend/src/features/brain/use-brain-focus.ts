import { useLocation, useSearch } from '@tanstack/react-router';
import { useOverview } from '@/features/overview/use-overview';
import { useIsNarrow } from '@/hooks/use-is-narrow';
import type { MemoryGraph, Overview } from '@/lib/api-types';
import { APPROVALS, HOME, INNER_PAGES } from '@/lib/pages';
import { CENTRE, RESTING, type BrainFocus } from './brain-focus';
import { projectMemory } from './project-notes';
import { useGraph } from './use-graph';

type BrainView = { mode: 'full' | 'dim' | 'small'; focus: BrainFocus };
type Address = { pathname: string; project?: string; view?: string; path?: string; id?: string };

const SCENE: Pick<BrainFocus, 'place' | 'distance'> = { place: [0.72, 0.47], distance: 13 };
const PROJECT: Pick<BrainFocus, 'place' | 'distance'> = { place: [0.7, 0.46], distance: 12.5 };
const RECORD: Pick<BrainFocus, 'place' | 'distance'> = { place: [0.78, 0.5], distance: null };

function approvalFocus(id: string | undefined, overview: Overview | undefined): BrainFocus {
  const deciding = overview?.queue.find((item) => item.id === id) ?? overview?.queue[0];
  return deciding ? { ...RESTING, ...RECORD, deciding: deciding.id } : { ...RESTING, ...SCENE };
}

function projectView({ project, view }: Address, overview: Overview | undefined, graph: MemoryGraph | undefined): BrainView {
  const title = project ?? overview?.projects[0]?.title;
  const lit = graph && title ? projectMemory(graph, title) : null;
  return view ? { mode: 'dim', focus: { ...RESTING, ...SCENE, lit } } : { mode: 'full', focus: { ...RESTING, ...PROJECT, lit } };
}

function viewOf(address: Address, overview: Overview | undefined, graph: MemoryGraph | undefined): BrainView {
  const { pathname, path, id } = address;
  if (INNER_PAGES.some((page) => page.to === pathname)) return { mode: 'small', focus: RESTING };
  if (pathname === '/record') return { mode: 'full', focus: { ...RESTING, ...RECORD, selected: path ?? null } };
  if (pathname === APPROVALS) return { mode: 'full', focus: approvalFocus(id, overview) };
  if (pathname === HOME) return projectView(address, overview, graph);
  return { mode: 'dim', focus: { ...RESTING, ...SCENE } };
}

// The address says what the screen is about, so the brain needs no state of its own.
export function useBrainFocus(): BrainView {
  const pathname = useLocation({ select: (location) => location.pathname });
  const search = useSearch({ strict: false });
  const overview = useOverview();
  const graph = useGraph();
  const isNarrow = useIsNarrow();
  const { mode, focus } = viewOf({ pathname, ...search }, overview.data, graph.data);
  return { mode, focus: isNarrow ? { ...focus, place: CENTRE, distance: null } : focus };
}
