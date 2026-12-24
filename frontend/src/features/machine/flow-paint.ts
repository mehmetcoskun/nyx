import { HALF, SMOOTH } from '@/lib/constants';
import type { Span } from './flow-layout';
import type { Side } from './machine-rows';

export type Path = { left: number; right: number; from: Span; to: Span };
type Spark = { load: number; seed: number; seconds: number };

const COLORS: Record<Side, string> = { agents: '255, 210, 31', general: '170, 170, 178' };
const SPARK_COLOR = '255, 246, 214';
const FAINT = 0.75;
const THINNEST = 1.2;
const THINNEST_BAR = 2.5;
// Each bolt is a wide glow, a narrow glow and a bright core.
const STROKES = [
  { width: 9, alpha: 0.1, color: COLORS.agents },
  { width: 3.6, alpha: 0.3, color: COLORS.agents },
  { width: 1.4, alpha: 0.95, color: SPARK_COLOR },
];
const BOLT = { step: 13, length: 0.5, cycle: 1.35, slowest: 0.35, fastest: 0.75, flicker: 18, spread: 26, calm: 3, ends: 6, least: 0.004, gain: 3, dim: 0.45 };
const NOISE = { stretch: 91.7, scale: 43_758.5, step: 7, tick: 13, seed: 31 };

function noise(value: number): number {
  const wave = Math.sin(value * NOISE.stretch) * NOISE.scale;
  return wave - Math.floor(wave);
}

export function paintBar(context: CanvasRenderingContext2D, side: Side, box: Span & { left: number; width: number }): void {
  context.fillStyle = `rgb(${COLORS[side]})`;
  context.fillRect(box.left, box.top, box.width, Math.max(THINNEST_BAR, box.height));
}

export function paintBand(context: CanvasRenderingContext2D, side: Side, { left, right, from, to }: Path, strength: number): void {
  const bend = (left + right) * HALF;
  const height = Math.max(THINNEST, from.height);
  const fill = context.createLinearGradient(left, 0, right, 0);
  fill.addColorStop(0, `rgba(${COLORS[side]}, ${strength * FAINT})`);
  fill.addColorStop(1, `rgba(${COLORS[side]}, ${strength})`);
  context.fillStyle = fill;
  context.beginPath();
  context.moveTo(left, from.top);
  context.bezierCurveTo(bend, from.top, bend, to.top, right, to.top);
  context.lineTo(right, to.top + height);
  context.bezierCurveTo(bend, to.top + height, bend, from.top + height, left, from.top + height);
  context.fill();
}

function boltPoints({ left, right, from, to }: Path, { load, seed, seconds }: Spark): [number, number][] {
  const speed = BOLT.slowest + Math.min(1, load * BOLT.gain) * BOLT.fastest;
  const head = (seconds * speed + noise(seed)) % BOLT.cycle;
  const tick = Math.floor(seconds * BOLT.flicker);
  const steps = Math.round((right - left) / BOLT.step);
  const spread = Math.min(BOLT.spread, BOLT.calm + from.height * HALF);
  const points: [number, number][] = [];
  for (let index = 0; index <= steps; index++) {
    const along = index / steps;
    if (along > head || along < head - BOLT.length) continue;
    const eased = along * along * (SMOOTH - 2 * along);
    const shake = (noise(index * NOISE.step + tick * NOISE.tick + seed * NOISE.seed) - HALF) * spread * Math.min(1, along * BOLT.ends, (1 - along) * BOLT.ends);
    points.push([left + (right - left) * along, from.top + (to.top - from.top) * eased + from.height * HALF + shake]);
  }
  return points;
}

// Lightning along the middle of a band; the busier the load, the faster and brighter.
export function paintBolt(context: CanvasRenderingContext2D, path: Path, spark: Spark): void {
  if (spark.load < BOLT.least) return;
  const points = boltPoints(path, spark);
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return;
  context.globalCompositeOperation = 'lighter';
  context.lineJoin = 'round';
  for (const { width, alpha, color } of STROKES) {
    const fade = context.createLinearGradient(first[0], 0, last[0] + 1, 0);
    fade.addColorStop(0, `rgba(${color}, 0)`);
    fade.addColorStop(1, `rgba(${color}, ${alpha * Math.min(1, BOLT.dim + spark.load * 2)})`);
    context.strokeStyle = fade;
    context.lineWidth = width;
    context.beginPath();
    for (const point of points) context.lineTo(...point);
    context.stroke();
  }
  context.globalCompositeOperation = 'source-over';
}
