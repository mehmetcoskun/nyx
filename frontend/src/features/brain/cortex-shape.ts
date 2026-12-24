import type { Vector3 } from 'three';
import { SMOOTH } from '@/lib/constants';
import { noise, type Point } from './noise';

const RADIUS = { x: 3.35, y: 3.05, z: 4.3 };
const FLAT_BASE = { depth: 0.3, end: 0.9 };
const TEMPLE = { side: 0.72, down: 0.46, front: 0.36, height: 0.62, spread: 0.13 };
const SIDE_CUT = { depth: 0.26, down: 0.14, slope: 0.34, width: 0.0035, sideStart: 0.35, sideEnd: 0.6, backStart: -0.35 };
const WARP = { scale: 2.6, shiftX: 9, shiftY: 31, amount: 1.7, depth: 1.2 };
const LARGE_FOLD = { scale: 4.1, sharpness: 4.6, power: 1.6 };
const SMALL_FOLD = { scale: 8.5, sharpness: 5, strength: 0.45 };
const MIDLINE = { top: 0.4, gap: 0.22 };

export function smoothStep(from: number, to: number, value: number): number {
  const part = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return part * part * (SMOOTH - 2 * part);
}

// Radius of the brain without folds, for a unit direction. Front is +z, top is +y.
export function hullRadius({ x: across, y: height, z: depth }: Point): number {
  let radius = 1 / Math.hypot(across / RADIUS.x, height / RADIUS.y, depth / RADIUS.z);
  if (height < 0) radius *= 1 - FLAT_BASE.depth * smoothStep(0, FLAT_BASE.end, -height);
  const side = Math.abs(across);
  const temple = (side - TEMPLE.side) ** 2 + (height + TEMPLE.down) ** 2 + (depth - TEMPLE.front) ** 2;
  radius += TEMPLE.height * Math.exp(-temple / TEMPLE.spread);
  const cut = Math.exp(-((height + SIDE_CUT.down + SIDE_CUT.slope * depth) ** 2) / SIDE_CUT.width);
  return radius - SIDE_CUT.depth * cut * smoothStep(SIDE_CUT.sideStart, SIDE_CUT.sideEnd, side) * smoothStep(SIDE_CUT.backStart, 0, depth);
}

// 0 on a ridge, 1 at the bottom of a groove.
export function foldDepth({ x: across, y: height, z: depth }: Point): number {
  const scaled = { x: across * WARP.scale, y: height * WARP.scale, z: depth * WARP.scale };
  const warpX = noise({ ...scaled, x: scaled.x + WARP.shiftX });
  const warpY = noise({ ...scaled, y: scaled.y + WARP.shiftY });
  const large = noise({
    x: across * LARGE_FOLD.scale + warpX * WARP.amount,
    y: height * LARGE_FOLD.scale + warpY * WARP.amount,
    z: depth * LARGE_FOLD.scale + warpX * WARP.depth,
  });
  const small = noise({ x: across * SMALL_FOLD.scale + warpY, y: height * SMALL_FOLD.scale, z: depth * SMALL_FOLD.scale + warpX });
  return Math.max(
    (1 - Math.min(1, Math.abs(large) * LARGE_FOLD.sharpness)) ** LARGE_FOLD.power,
    SMALL_FOLD.strength * (1 - Math.min(1, Math.abs(small) * SMALL_FOLD.sharpness)) ** 2,
  );
}

export function isInsideBrain(point: Vector3, margin: number): boolean {
  const length = point.length() || Number.EPSILON;
  const direction = { x: point.x / length, y: point.y / length, z: point.z / length };
  return length * margin < hullRadius(direction) && Math.abs(point.x) > (point.y > MIDLINE.top ? MIDLINE.gap : 0);
}
