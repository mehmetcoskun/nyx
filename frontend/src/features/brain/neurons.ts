import { CatmullRomCurve3, Vector3 } from 'three';
import type { GraphNode, MemoryGraph } from '@/lib/api-types';
import { isInsideBrain } from './cortex-shape';
import { SeededRandom } from './random';

export type Neuron = {
  id: string;
  title: string;
  isAgent: boolean;
  isProject: boolean;
  isPending: boolean;
  isDone: boolean;
  size: number;
  home: Vector3;
  offset: Vector3;
  away: Vector3 | null;
  light: number;
  grow: number;
  flash: number;
};
export type Axon = { from: number; to: number; curve: Vector3[]; light: number; grow: number; base: number };
export type Network = { neurons: Neuron[]; axons: Axon[]; indexById: Map<string, number>; neighbours: number[][] };

const SIZES: Record<string, number> = { project: 0.36, rule: 0.24, decision: 0.22, note: 0.2, person: 0.2, source: 0.18, task: 0.15, session: 0.15 };
const DEFAULT_SIZE = 0.18;
const AGENT_SIZE = 0.15;
// Very large vaults show their newest notes; every project and every waiting draft always has a neuron.
const MAX_NOTES = 260;
const CROWDED = 150;
const GENERAL_CENTRE = new Vector3(-0.35, -0.75, 0.4);
const SPIRAL = { turn: 2.39996, top: 0.95, fall: 1.5, flatten: 0.6, x: 2, y: 1.7, z: 2.9, lift: 0.25 };
const PLACING = { tries: 400, gap: 0.82, margin: 1.2, every: 40, gapShrink: 0.88, spreadGrow: 1.08 };
const STEM = { side: 0.2, top: -2.05, step: 0.5, start: -1.5, height: 2.6, forward: 0.75, bend: 1.1 };
const WAITING = { first: -0.38, sweep: 1.12, side: 1.25, height: 4, depth: 5.9 };
const CURVE = { steps: 30, bend: 0.13, first: 0.3, second: 0.68 };

function newNeuron(id: string, home: Vector3, size: number): Neuron {
  return {
    id,
    title: '',
    isAgent: false,
    isProject: false,
    isPending: false,
    isDone: false,
    size,
    home,
    offset: new Vector3(),
    away: null,
    light: 0,
    grow: 0,
    flash: 0,
  };
}

// Agents sit on the brain stem: that is where they plug into the memory.
function agentNeuron(name: string, order: number): Neuron {
  const height = STEM.top - order * STEM.step;
  const along = (STEM.start - height) / STEM.height;
  const home = new Vector3(order % 2 ? STEM.side : -STEM.side, height, -STEM.forward - along * along * STEM.bend);
  return { ...newNeuron(name, home, AGENT_SIZE), isAgent: true };
}

function projectCentres(nodes: GraphNode[]): Map<string, Vector3> {
  const titles = nodes.filter((node) => node.kind === 'project').map((node) => node.title);
  return new Map(
    titles.map((title, order) => {
      const height = SPIRAL.top - (SPIRAL.fall * order) / Math.max(1, titles.length - 1);
      const angle = order * SPIRAL.turn;
      const reach = Math.sqrt(1 - height * height * SPIRAL.flatten);
      return [title, new Vector3(Math.cos(angle) * reach * SPIRAL.x, height * SPIRAL.y + SPIRAL.lift, Math.sin(angle) * reach * SPIRAL.z)];
    }),
  );
}

// Looks for a free spot near the project, and settles for a tighter one when the area is crowded.
function findSpot(id: string, centre: Vector3, taken: Vector3[]): Vector3 {
  const random = new SeededRandom(id);
  let gap = PLACING.gap;
  let spread = 1;
  let spot = centre.clone();
  for (let attempt = 1; attempt <= PLACING.tries; attempt += 1) {
    spot = centre.clone().add(random.wander(spread));
    const room = gap;
    if (isInsideBrain(spot, PLACING.margin) && taken.every((other) => other.distanceTo(spot) > room)) return spot;
    if (attempt % PLACING.every === 0) {
      gap *= PLACING.gapShrink;
      spread *= PLACING.spreadGrow;
    }
  }
  return spot;
}

function waitingSpot(order: number, count: number): Vector3 {
  const angle = WAITING.first + (order / Math.max(1, count - 1)) * WAITING.sweep;
  return new Vector3((order % 2 ? 1 : -1) * WAITING.side, Math.sin(angle) * WAITING.height, Math.cos(angle) * WAITING.depth);
}

function chooseNodes(nodes: GraphNode[]): GraphNode[] {
  const isKept = (node: GraphNode) => node.kind === 'project' || node.isPending;
  const newest = nodes.filter((node) => !isKept(node)).sort((left, right) => right.updated.localeCompare(left.updated));
  const notes = newest.slice(0, MAX_NOTES).sort((left, right) => left.id.localeCompare(right.id));
  return [...nodes.filter((node) => node.kind === 'project'), ...notes.concat(nodes.filter((node) => node.isPending && node.kind !== 'project'))];
}

function growAxon(from: number, to: number, neurons: Neuron[]): Axon {
  const [start, end] = [neurons[from].home, neurons[to].home];
  const random = new SeededRandom(`${neurons[from].id} ${neurons[to].id}`);
  const bend = () => random.wander(start.distanceTo(end) * CURVE.bend);
  const middle = [CURVE.first, CURVE.second].map((part) => start.clone().lerp(end, part).add(bend()));
  return { from, to, curve: new CatmullRomCurve3([start, ...middle, end]).getPoints(CURVE.steps), light: 0, grow: 0, base: 0 };
}

export function buildNetwork(graph: MemoryGraph, agents: string[]): Network {
  const nodes = chooseNodes(graph.nodes);
  const centres = projectCentres(nodes);
  const scale = Math.min(1, Math.sqrt(CROWDED / Math.max(1, nodes.length)));
  const taken: Vector3[] = [];
  const waitingCount = nodes.filter((node) => node.isPending).length;
  let waiting = 0;
  const neurons = nodes.map((node) => {
    const centre = centres.get(node.project ?? '') ?? GENERAL_CENTRE;
    const home = node.kind === 'project' ? centre : findSpot(node.id, centre, taken);
    taken.push(home);
    const neuron = { ...newNeuron(node.id, home, (SIZES[node.kind] ?? DEFAULT_SIZE) * scale), title: node.title, isProject: node.kind === 'project' };
    if (!node.isPending) return { ...neuron, isDone: node.isDone };
    const away = waitingSpot(waiting, waitingCount).sub(home);
    waiting += 1;
    return { ...neuron, isPending: true, away, offset: away.clone() };
  });
  neurons.push(...agents.map(agentNeuron));
  const indexById = new Map(neurons.map((neuron, index) => [neuron.id, index]));
  const neighbours: number[][] = neurons.map(() => []);
  const axons = graph.links.flatMap(([left, right]) => {
    const [from, to] = [indexById.get(left), indexById.get(right)];
    if (from === undefined || to === undefined) return [];
    neighbours[from].push(to);
    neighbours[to].push(from);
    return [growAxon(from, to, neurons)];
  });
  return { neurons, axons, indexById, neighbours };
}
