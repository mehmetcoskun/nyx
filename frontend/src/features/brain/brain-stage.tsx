import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { useMeta } from '@/features/meta/use-meta';
import { useOverview } from '@/features/overview/use-overview';
import { cn } from '@/lib/class-names';
import { APPROVALS, HOME } from '@/lib/pages';
import { onBrainFire } from './brain-signal';
import { useBrainFocus } from './use-brain-focus';
import { useBrainScene } from './use-brain-scene';
import { useGraph } from './use-graph';

const FULL = 'inset-0 max-md:relative max-md:h-[270px] max-md:shrink-0';
const MODES = {
  full: FULL,
  dim: `${FULL} opacity-55`,
  small: 'top-20 left-10 z-[2] h-16 w-[104px] overflow-hidden rounded-xl max-md:left-4',
};

export function BrainStage() {
  const navigate = useNavigate();
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const graph = useGraph().data;
  const delivery = useOverview().data?.lastDelivery;
  const agents = useMeta().data?.clients;
  const { mode, focus } = useBrainFocus();

  const open = (id: string) => {
    const node = graph?.nodes.find((entry) => entry.id === id);
    if (!node) void navigate({ to: '/sessions' });
    else if (node.isPending) void navigate({ to: APPROVALS, search: { id } });
    else if (node.kind === 'project') void navigate({ to: HOME, search: { project: node.title } });
    else void navigate({ to: '/record', search: { path: id } });
  };
  const leave = () => {
    const project = graph?.nodes.find((node) => node.id === focus.selected)?.project;
    if (focus.selected || mode === 'small') void navigate({ to: HOME, search: { project: project ?? undefined } });
  };
  const scene = useBrainScene(canvas, labels, { onOpen: open, onMiss: leave });

  useEffect(() => {
    if (scene && graph && agents)
      scene.setGraph(
        graph,
        agents.filter((agent) => agent.isConnected).map((agent) => agent.name),
      );
  }, [scene, graph, agents]);
  useEffect(() => scene?.setFocus(focus), [scene, focus]);
  useEffect(() => onBrainFire((agent, noteIds) => scene?.fire(agent, noteIds)), [scene]);

  // Only a message that arrives while the page is open is news; the one already there on load is not.
  const seenDelivery = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    if (!scene || delivery === undefined) return;
    const isNews = seenDelivery.current !== undefined && seenDelivery.current !== delivery?.at;
    seenDelivery.current = delivery?.at ?? null;
    if (isNews && delivery)
      scene.fire(
        delivery.client,
        delivery.notes.map((note) => note.path),
      );
  }, [scene, delivery]);

  return (
    <div aria-hidden="true" className={cn('absolute transition-opacity duration-300', MODES[mode])}>
      <canvas ref={canvas} className="block size-full touch-pan-y" />
      <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" />
    </div>
  );
}
