import { useEffect, useRef, useState, type RefObject } from 'react';
import type { BrainScene } from './brain-scene';

type BrainEvents = { onOpen: (id: string) => void; onMiss: () => void };

// The 3D code is large, so it loads after the page is already readable. Without WebGL the page simply has no brain.
export function useBrainScene(canvas: RefObject<HTMLCanvasElement | null>, labels: RefObject<HTMLDivElement | null>, events: BrainEvents) {
  const [scene, setScene] = useState<BrainScene | null>(null);
  const latest = useRef(events);
  useEffect(() => {
    latest.current = events;
  }, [events]);

  useEffect(() => {
    let isGone = false;
    let built: BrainScene | null = null;
    const start = async () => {
      const module = await import('./brain-scene');
      if (isGone || !canvas.current || !labels.current) return;
      built = new module.BrainScene(canvas.current, labels.current, {
        onOpen: (id) => latest.current.onOpen(id),
        onMiss: () => latest.current.onMiss(),
      });
      setScene(built);
    };
    start().catch((error: unknown) => console.warn(error));
    return () => {
      isGone = true;
      built?.dispose();
      setScene(null);
    };
  }, [canvas, labels]);
  return scene;
}
