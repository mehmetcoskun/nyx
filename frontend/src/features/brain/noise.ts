import { SeededRandom } from './random';

export type Point = { x: number; y: number; z: number };

const TABLE_SIZE = 256;
const TABLE_MASK = 255;
const CORNERS = 8;
const FADE = { fifth: 6, fourth: 15, third: 10 };
const GRADIENTS = [
  [1, 1, 0],
  [-1, 1, 0],
  [1, -1, 0],
  [-1, -1, 0],
  [1, 0, 1],
  [-1, 0, 1],
  [1, 0, -1],
  [-1, 0, -1],
  [0, 1, 1],
  [0, -1, 1],
  [0, 1, -1],
  [0, -1, -1],
];

function shuffledTable(): number[] {
  const random = new SeededRandom('cortex');
  const keyed = Array.from({ length: TABLE_SIZE }, (_, index) => ({ index, key: random.next() }));
  return keyed.sort((left, right) => left.key - right.key).map((entry) => entry.index);
}

const TABLE = shuffledTable();

function fade(value: number): number {
  return value * value * value * (value * (value * FADE.fifth - FADE.fourth) + FADE.third);
}

function lookUp(column: number, row: number, layer: number): number {
  return TABLE[(TABLE[(TABLE[column & TABLE_MASK] + row) & TABLE_MASK] + layer) & TABLE_MASK];
}

// Gradient noise in about -1..1; the folds of the cortex are cut along its zero line.
export function noise(point: Point): number {
  const column = Math.floor(point.x);
  const row = Math.floor(point.y);
  const layer = Math.floor(point.z);
  const inner = { x: point.x - column, y: point.y - row, z: point.z - layer };
  const blend = { x: fade(inner.x), y: fade(inner.y), z: fade(inner.z) };
  let sum = 0;
  for (let corner = 0; corner < CORNERS; corner += 1) {
    const right = corner & 1;
    const up = (corner >> 1) & 1;
    const front = corner >> 2;
    const weight = (right ? blend.x : 1 - blend.x) * (up ? blend.y : 1 - blend.y) * (front ? blend.z : 1 - blend.z);
    const slope = GRADIENTS[lookUp(column + right, row + up, layer + front) % GRADIENTS.length];
    sum += weight * (slope[0] * (inner.x - right) + slope[1] * (inner.y - up) + slope[2] * (inner.z - front));
  }
  return sum;
}
