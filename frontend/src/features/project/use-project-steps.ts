import { useNavigate } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { useIsNarrow } from '@/hooks/use-is-narrow';
import { HOME } from '@/lib/pages';

const LEAST_SCROLL = 14;
const PAUSE_MS = 520;
const STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
const CONTROLS = 'input, textarea, select';

// The wheel and the arrow keys turn to the next project; one push of a trackpad counts once.
export function useProjectSteps(titles: string[], current: number): (step: number) => void {
  const navigate = useNavigate();
  const isNarrow = useIsNarrow();
  const turnedAt = useRef(0);
  const step = (by: number) => void navigate({ to: HOME, search: { project: titles[(current + by + titles.length) % titles.length] } });
  const latest = useRef(step);

  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const by = STEPS[event.key];
      if (!by || (event.target instanceof Element && event.target.matches(CONTROLS))) return;
      event.preventDefault();
      latest.current(by);
    };
    const onWheel = (event: WheelEvent) => {
      if (isNarrow || Math.abs(event.deltaY) < LEAST_SCROLL || performance.now() - turnedAt.current < PAUSE_MS) return;
      turnedAt.current = performance.now();
      latest.current(Math.sign(event.deltaY));
    };
    addEventListener('keydown', onKey);
    addEventListener('wheel', onWheel, { passive: true });
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('wheel', onWheel);
    };
  }, [isNarrow]);
  return step;
}
