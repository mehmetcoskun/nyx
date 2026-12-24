import { Vector3 } from 'three';
import type { Neuron } from './neurons';
import { SeededRandom } from './random';
import { TubeBuffer } from './tube-buffer';

const ARMS = { least: 5, extra: 3, turn: 2.39996, tilt: 0.2, start: 0.25, thickness: 0.7, shortest: 0.7, lengthRange: 0.5 };
const REACH = { base: 0.5, perSize: 1.5, agent: 0.34 };
const LEVELS = [
  { steps: 7, sides: 6, span: 0.42 },
  { steps: 5, sides: 4, span: 0.33 },
  { steps: 5, sides: 4, span: 0.25 },
];
const TAPER = { base: 0.05, bulk: 0.62, fall: 6.5, thin: 0.62 };
const WOBBLE = 0.17;
const FORK = { count: 2, turn: 0.55, shortest: 0.62, range: 0.3 };

type Branch = { from: Vector3; heading: Vector3; radius: number; length: number; level: number; start: number };

class DendriteGrower {
  private readonly cells: TubeBuffer;
  private readonly owner: number;
  private readonly size: number;
  private readonly random: SeededRandom;

  constructor(cells: TubeBuffer, owner: number, neuron: Neuron) {
    this.cells = cells;
    this.owner = owner;
    this.size = neuron.size;
    this.random = new SeededRandom(neuron.id);
  }

  growAll(neuron: Neuron): void {
    const count = ARMS.least + Math.floor(this.random.next() * ARMS.extra);
    const spin = this.random.next() * 2 * Math.PI;
    const reach = neuron.isAgent ? REACH.agent : REACH.base + neuron.size * REACH.perSize;
    for (let arm = 0; arm < count; arm += 1) {
      const height = 1 - (2 * arm + 1) / count;
      const across = Math.sqrt(1 - height * height);
      const angle = arm * ARMS.turn + spin;
      const heading = new Vector3(Math.cos(angle) * across, height, Math.sin(angle) * across).add(this.random.wander(ARMS.tilt)).normalize();
      const from = neuron.home.clone().addScaledVector(heading, neuron.size * ARMS.start);
      const length = reach * (ARMS.shortest + this.random.next() * ARMS.lengthRange);
      this.grow({ from, heading, radius: neuron.size * ARMS.thickness, length, level: 0, start: 0 });
    }
  }

  private grow({ from, heading, radius, length, level, start }: Branch): void {
    const { steps, sides, span } = LEVELS[level];
    const points = [from.clone()];
    const radii = [radius];
    const direction = heading.clone();
    let tip = from.clone();
    for (let step = 1; step <= steps; step += 1) {
      direction.add(this.random.wander(WOBBLE)).normalize();
      tip = tip.clone().addScaledVector(direction, length / steps);
      points.push(tip);
      const along = step / steps;
      radii.push(level === 0 ? this.size * (TAPER.base + TAPER.bulk * Math.exp(-along * TAPER.fall)) : radius * (1 - TAPER.thin * along));
    }
    this.cells.add({ points, radii, sides, tag: (along) => [this.owner, start + along * span] });
    if (level === LEVELS.length - 1) return;
    for (let fork = 0; fork < FORK.count; fork += 1) {
      const turned = direction.clone().add(this.random.wander(FORK.turn)).normalize();
      const shorter = length * (FORK.shortest + this.random.next() * FORK.range);
      this.grow({ from: tip, heading: turned, radius: radii[steps], length: shorter, level: level + 1, start: start + span });
    }
  }
}

export function growDendrites(neurons: Neuron[]): TubeBuffer {
  const cells = new TubeBuffer();
  neurons.forEach((neuron, owner) => new DendriteGrower(cells, owner, neuron).growAll(neuron));
  return cells;
}
