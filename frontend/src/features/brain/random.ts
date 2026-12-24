import { Vector3 } from 'three';

const HASH_START = 0x811c9dc5;
const HASH_PRIME = 0x01000193;
const STEP = 0x6d2b79f5;
const MIX = { first: 15, second: 7, third: 14, salt: 61 };
const UINT_RANGE = 4294967296;
const TINY = 1e-9;

// Seeded by a note's own id, so a neuron keeps its place and shape between visits.
export class SeededRandom {
  private state = HASH_START;

  constructor(seed: string) {
    for (const letter of seed) this.state = Math.imul(this.state ^ (letter.codePointAt(0) ?? 0), HASH_PRIME);
  }

  next(): number {
    this.state = (this.state + STEP) | 0;
    let mixed = Math.imul(this.state ^ (this.state >>> MIX.first), 1 | this.state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> MIX.second), MIX.salt | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> MIX.third)) >>> 0) / UINT_RANGE;
  }

  wander(spread: number): Vector3 {
    return new Vector3(this.gauss() * spread, this.gauss() * spread, this.gauss() * spread);
  }

  private gauss(): number {
    return Math.sqrt(2 * -Math.log(this.next() + TINY)) * Math.cos(2 * Math.PI * this.next());
  }
}
