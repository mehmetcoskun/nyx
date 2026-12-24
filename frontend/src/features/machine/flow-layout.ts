import { HALF } from '@/lib/constants';
import type { Side } from './machine-rows';

export type FlowRow = { id: string; side: Side; value: number };
export type Span = { top: number; height: number };
type Band = { id: string; side: Side; from: Span; to: Span; middle: number };
export type FlowLayout = { source: Record<Side, Span>; hub: Record<Side, Span>; bands: Band[]; total: number };
type Size = { height: number; top: number };

const SIDE_GAP = 14;
const HUB_GAP = 54;
const ROW_PADDING = 7;
const SPARE_SLOTS = 0.8;
const SHRINK = 0.94;
const MOST_TRIES = 60;

function add(rows: readonly FlowRow[]): number {
  return rows.reduce((total, row) => total + row.value, 0);
}

// Big shares get thick bands, small ones still keep a line tall enough to read and press.
export function layoutFlow(rows: readonly FlowRow[], { height, top }: Size): FlowLayout {
  const room = height - top;
  const total = add(rows) || 1;
  const slot = room / (rows.length + SPARE_SLOTS);
  const rowHeight = (value: number, unit: number) => Math.max(slot, value * unit + ROW_PADDING);
  let unit = room / total;
  for (let tries = 0; tries < MOST_TRIES && rows.reduce((sum, row) => sum + rowHeight(row.value, unit), SIDE_GAP) > room; tries++) unit *= SHRINK;

  const agents = rows.filter((row) => row.side === 'agents');
  const general = rows.filter((row) => row.side === 'general');
  const tall = { agents: add(agents) * unit, general: add(general) * unit };
  const middle = top + room * HALF;
  const sourceTop = middle - (tall.agents + tall.general) * HALF;
  const hubTop = Math.max(top, middle - (tall.agents + tall.general + HUB_GAP) * HALF);
  const hub = { agents: { top: hubTop, height: tall.agents }, general: { top: hubTop + tall.agents + HUB_GAP, height: tall.general } };

  let line = top;
  const place = (group: FlowRow[], side: Side): Band[] => {
    let from = hub[side].top;
    return group.map((row) => {
      const thick = row.value * unit;
      const tallest = rowHeight(row.value, unit);
      const center = line + tallest * HALF;
      const band = { id: row.id, side, from: { top: from, height: thick }, to: { top: center - thick * HALF, height: thick }, middle: center };
      from += thick;
      line += tallest;
      return band;
    });
  };
  const upper = place(agents, 'agents');
  line += SIDE_GAP;
  return {
    source: { agents: { top: sourceTop, height: tall.agents }, general: { top: sourceTop + tall.agents, height: tall.general } },
    hub,
    bands: [...upper, ...place(general, 'general')],
    total,
  };
}
