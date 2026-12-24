import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/class-names';
import { FlowScene } from './flow-scene';
import { formatLoad } from './format-load';
import type { MachineRow, Metric } from './machine-rows';

type PowerFlowProps = { rows: MachineRow[]; metric: Metric; picked: string; onPick: (id: string) => void };

const HEAD = 'pointer-events-none absolute top-0 left-0 text-[13px] whitespace-nowrap text-muted';
const ROW =
  'absolute top-0 left-0 -mt-[13px] flex h-[26px] w-[252px] cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 text-left text-[13px] text-ink hover:bg-accent-soft';

function add(rows: MachineRow[]): number {
  return rows.reduce((sum, row) => sum + row.value, 0);
}

export function PowerFlow({ rows, metric, picked, onPick }: PowerFlowProps) {
  const { t, i18n } = useTranslation();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<FlowScene | null>(null);
  useEffect(() => {
    if (!box.current || !canvas.current) return;
    const built = new FlowScene(box.current, canvas.current);
    setScene(built);
    return () => built.dispose();
  }, []);
  useEffect(() => scene?.update(rows, { picked, measure: metric }), [scene, rows, picked, metric]);

  const show = (value: number) => formatLoad(value, metric, i18n.language);
  const heads = [
    { id: 'all', name: t('machine.computer'), value: add(rows) },
    { id: 'agents', name: t('machine.agents'), value: add(rows.filter((row) => row.side === 'agents')) },
    { id: 'general', name: t('machine.general'), value: add(rows.filter((row) => row.side === 'general')) },
  ];
  return (
    <div ref={box} className="absolute inset-3.5 tabular-nums">
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {heads.map((head) => (
        <span key={head.id} data-flow={head.id} className={HEAD}>
          {head.name} <b className="text-ink">{show(head.value)}</b>
        </span>
      ))}
      {rows.map((row) => (
        <button
          key={row.id}
          type="button"
          data-flow={row.id}
          aria-pressed={row.id === picked}
          onClick={() => onPick(row.id)}
          className={cn(ROW, row.id === picked && 'bg-selected')}
        >
          <span className="min-w-0 flex-1 truncate">
            <span className="font-semibold">{row.label ? t(`machine.${row.label}`) : row.name}</span>
            {row.project ? <span className="ml-1.5 text-muted">{row.project}</span> : null}
          </span>
          <b>{show(row.value)}</b>
        </button>
      ))}
    </div>
  );
}
