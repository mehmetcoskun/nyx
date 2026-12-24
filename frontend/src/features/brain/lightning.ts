import { AdditiveBlending, BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial, Vector3, type Camera } from 'three';
import { AXES, HALF } from '@/lib/constants';
import { BOLT_SHADER } from './shaders';

// A path is a list of points, or a function that returns one while the ends still move.
type BoltPath = Vector3[] | (() => Vector3[]);
export type BoltOptions = {
  at: number;
  power?: number;
  width?: number;
  lead?: number;
  life?: number;
  hold?: number;
  twigs?: number;
  jitter?: number;
  isLoose?: boolean;
  onHit?: () => void;
};
type Twig = { index: number; length: number; lean: Vector3 };
type Bolt = Required<Omit<BoltOptions, 'twigs' | 'onHit'>> & { path: BoltPath; seed: number; twigs: Twig[]; onHit: (() => void) | null };

const MAX_BOLTS = 150;
const SEGMENTS = 36;
const QUAD = 6;
const REFORM_PER_SECOND = 24;
const HASH = { step: 127.1, shift: 11.7, scale: 43758.5453 };
const LEAD = { base: 0.13, perDistance: 0.035 };
const JITTER = { base: 0.05, perDistance: 0.042 };
const DEFAULT_LIFE = 0.6;
const DEFAULT_TWIGS = 3;
const TWIG = { first: 5, range: 26, length: 0.1, lengthRange: 0.2, forward: 0.8, jitter: 0.14, power: 0.5, width: 0.62, seedIndex: 7, seedLength: 3 };
const LEAN_SEEDS = [5, 9, 13];
// Slow bends move with time; the finer ones jump every time the bolt re-forms.
const WAVES = [
  { count: 3, strength: 0.9, shift: 0 },
  { count: 8, strength: 0.62, shift: 90 },
  { count: 19, strength: 0.34, shift: 400 },
];
const SEEDS = { bolt: 31, tick: 13, second: 77 };
const SLOW_SPEED = 1.3;
const ANCHOR = 7;
const FLICKER = { base: 0.82, range: 0.36 };
const POWER = { growing: 0.7, after: 1.5, fade: 4.2 };
const RIBBON_WIDTH = 0.0125;
const LOOSE_TAPER = 0.85;
const TINY = 1e-4;

function hash(value: number): number {
  const wave = Math.sin(value * HASH.step + HASH.shift) * HASH.scale;
  return wave - Math.floor(wave);
}

function jagged(position: number, seed: number): number {
  const whole = Math.floor(position);
  const part = position - whole;
  return (hash(whole + seed) * (1 - part) + hash(whole + 1 + seed) * part) * 2 - 1;
}

function readPath(path: BoltPath): Vector3[] {
  return typeof path === 'function' ? path() : path;
}

function newLine(): Vector3[] {
  return Array.from({ length: SEGMENTS + 1 }, () => new Vector3());
}

type Shape = { jitter: number; seed: number; clock: number; isLoose: boolean };
type Ribbon = { head: number; power: number; width: number; isTapered: boolean };

// Jagged ribbons that re-form many times a second, with side branches.
export class Lightning {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly positions = new BufferAttribute(new Float32Array(MAX_BOLTS * (SEGMENTS + 1) * 2 * AXES), AXES);
  private readonly tags = new BufferAttribute(new Float32Array(MAX_BOLTS * (SEGMENTS + 1) * 2 * 2), 2);
  private readonly line = newLine();
  private readonly twig = newLine();
  private readonly eye = new Vector3();
  private bolts: Bolt[] = [];
  private used = 0;
  private serial = 1;

  constructor() {
    const geometry = new BufferGeometry();
    const triangles: number[] = [];
    for (let bolt = 0; bolt < MAX_BOLTS; bolt += 1) {
      for (let step = 0; step < SEGMENTS; step += 1) {
        const first = (bolt * (SEGMENTS + 1) + step) * 2;
        const [second, third, fourth] = [first + 1, first + 2, first + 1 + 2];
        triangles.push(first, second, third, second, fourth, third);
      }
    }
    geometry.setAttribute('position', this.positions);
    geometry.setAttribute('dat', this.tags);
    geometry.setIndex(triangles);
    const material = new ShaderMaterial({ ...BOLT_SHADER, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending });
    this.mesh = new Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  strike(path: BoltPath, options: BoltOptions): void {
    const points = readPath(path);
    const distance = points[0].distanceTo(points[points.length - 1]);
    const seed = this.serial;
    this.serial += 1;
    const twigs = Array.from({ length: options.twigs ?? DEFAULT_TWIGS }, (_, index) => ({
      index: TWIG.first + Math.floor(hash(seed * TWIG.seedIndex + index) * TWIG.range),
      length: distance * (TWIG.length + TWIG.lengthRange * hash(seed * TWIG.seedLength + index)),
      lean: new Vector3(...LEAN_SEEDS.map((step) => hash(seed + index * step) - HALF)).normalize(),
    }));
    this.bolts.push({
      power: 1,
      width: 1,
      lead: LEAD.base + distance * LEAD.perDistance,
      life: DEFAULT_LIFE,
      hold: 0,
      jitter: JITTER.base + distance * JITTER.perDistance,
      isLoose: false,
      ...options,
      onHit: options.onHit ?? null,
      path,
      seed,
      twigs,
    });
  }

  update(clock: number, camera: Camera): void {
    this.used = 0;
    this.eye.copy(camera.position);
    this.bolts = this.bolts.filter((bolt) => clock - bolt.at <= bolt.lead + bolt.hold + bolt.life);
    for (const bolt of this.bolts) if (clock >= bolt.at) this.draw(bolt, clock);
    this.mesh.geometry.setDrawRange(0, this.used * SEGMENTS * QUAD);
    this.positions.needsUpdate = true;
    this.tags.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  private draw(bolt: Bolt, clock: number): void {
    const age = clock - bolt.at;
    const head = Math.min(1, age / bolt.lead);
    if (head === 1 && bolt.onHit) {
      bolt.onHit();
      bolt.onHit = null;
    }
    const past = age - bolt.lead - bolt.hold;
    const settled = past < 0 ? 1 : POWER.after * Math.exp((-POWER.fade * past) / bolt.life);
    const flicker = FLICKER.base + FLICKER.range * hash(Math.floor(clock * REFORM_PER_SECOND) + bolt.seed);
    const power = bolt.power * flicker * (head < 1 ? POWER.growing : settled);
    const path = readPath(bolt.path);
    this.shape(this.line, path, { jitter: bolt.jitter, seed: bolt.seed, clock, isLoose: bolt.isLoose });
    this.ribbon(this.line, { head, power, width: bolt.width, isTapered: bolt.isLoose });
    const along = path[path.length - 1].clone().sub(path[0]).normalize();
    for (const twig of bolt.twigs) {
      if (head * SEGMENTS <= twig.index) continue;
      const root = this.line[twig.index];
      const tip = root
        .clone()
        .addScaledVector(along, twig.length * TWIG.forward)
        .addScaledVector(twig.lean, twig.length);
      this.shape(this.twig, [root, tip], { jitter: twig.length * TWIG.jitter, seed: bolt.seed + twig.index, clock, isLoose: true });
      this.ribbon(this.twig, { head: 1, power: power * TWIG.power, width: bolt.width * TWIG.width, isTapered: true });
    }
  }

  private shape(out: Vector3[], path: Vector3[], { jitter, seed, clock, isLoose }: Shape): void {
    const last = path.length - 1;
    const chord = path[last].clone().sub(path[0]).normalize();
    const first = new Vector3(chord.y, chord.z, chord.x).cross(chord);
    if (first.lengthSq() < TINY) first.set(0, 1, 0).cross(chord);
    first.normalize();
    const second = chord.clone().cross(first);
    const tick = Math.floor(clock * REFORM_PER_SECOND) * SEEDS.tick;
    const bend = (along: number, base: number, speed: number) =>
      WAVES.reduce((sum, wave, order) => {
        const isSlow = order === 0;
        return sum + jagged(along * wave.count + (isSlow ? clock * speed : 0), base + wave.shift + (isSlow ? 0 : tick)) * wave.strength;
      }, 0);
    out.forEach((point, step) => {
      const along = step / SEGMENTS;
      const segment = Math.min(last - 1, Math.floor(along * last));
      const hold = Math.min(1, along * ANCHOR) * (isLoose ? 1 : Math.min(1, (1 - along) * ANCHOR)) * jitter;
      point
        .lerpVectors(path[segment], path[segment + 1], along * last - segment)
        .addScaledVector(first, bend(along, seed * SEEDS.bolt, SLOW_SPEED) * hold)
        .addScaledVector(second, bend(along, seed * SEEDS.bolt + SEEDS.second, -SLOW_SPEED) * hold);
    });
  }

  private ribbon(points: Vector3[], { head, power, width, isTapered }: Ribbon): void {
    if (this.used >= MAX_BOLTS) return;
    const base = this.used * (SEGMENTS + 1) * 2;
    const end = head * SEGMENTS;
    this.used += 1;
    for (let step = 0; step <= SEGMENTS; step += 1) {
      const point = points[Math.min(step, Math.ceil(end))];
      const forward = points[Math.min(SEGMENTS, step + 1)].clone().sub(points[Math.max(0, step - 1)]);
      const side = this.eye.clone().sub(point);
      const distance = side.length();
      side
        .cross(forward)
        .normalize()
        .multiplyScalar(distance * RIBBON_WIDTH * width);
      const strength = power * (isTapered ? 1 - LOOSE_TAPER * (step / SEGMENTS) : 1);
      [-1, 1].forEach((edge, order) => {
        const index = base + step * 2 + order;
        this.positions.setXYZ(index, point.x + side.x * edge, point.y + side.y * edge, point.z + side.z * edge);
        this.tags.setXY(index, edge, step > end ? 0 : strength);
      });
    }
  }
}
