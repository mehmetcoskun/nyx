import { Vector3 } from 'three';
import { HALF } from '@/lib/constants';
import type { BrainFocus } from './brain-focus';
import { ease } from './ease';
import type { Lightning } from './lightning';
import type { Network, Neuron } from './neurons';

const BIRTH_SECONDS = 1.8;
const BIRTH = { front: 4.5, depth: 9.5, spread: 0.55, length: 0.45, axons: 0.8 };
const LIGHT = { done: 0.13, pending: 0.36, rest: 0.3, dimmed: 0.24, unlit: 0.14, lit: 0.66, project: 1, told: 1, deciding: 0.9, chosen: 1.4, flash: 1.5 };
const AXON_LIGHT = { chosen: 0.5, full: 1.02, quiet: 0.4 };
const SPEED = { light: 6, flashLight: 26, grow: 2.6, travel: 2, axonGrow: 2.2, axonLight: 5 };
const FLASH_FADE = 1.9;
const FLASH_FAST = 0.5;
const FLASH_CORONA = 0.35;
const SETTLED = 0.02;
const BEAT = { seconds: 0.42, power: 0.7, twigs: 3, life: 0.5, flash: 0.4 };
const CORONA = { seconds: 0.09, start: 0.5, reach: 1.7, reachRange: 1.6, lead: 0.03, life: 0.2, power: 0.75, width: 0.7, jitter: 0.28 };
const DELIVERY = { first: 0.2, every: 0.26, power: 1.15, width: 1.3, twigs: 5, life: 0.9, seconds: 5, bend: new Vector3(0.3, 0.5, 0), bendAt: 0.4 };
const ARRIVAL = { first: 0.4, every: 0.18, hold: 1.2, power: 1.15, width: 1.3, twigs: 4, flash: 0.6 };

type Moment = { at: number; run: () => void };

function spotOf(neuron: Neuron): Vector3 {
  return neuron.home.clone().add(neuron.offset);
}

// Decides how bright everything is and when lightning strikes. Nothing here draws.
export class BrainMood {
  hovered: number | null = null;
  clock = 0;
  born: number;
  told: Set<number> | null = null;
  selected: number | null = null;
  private readonly network: Network;
  private readonly lightning: Lightning;
  private readonly isCalm: boolean;
  private lit: Set<number> | null = null;
  private deciding: number | null = null;
  private moments: Moment[] = [];
  private nextBeat = 0;
  private nextCorona = 0;

  constructor(network: Network, lightning: Lightning, isCalm: boolean) {
    this.network = network;
    this.lightning = lightning;
    this.isCalm = isCalm;
    this.born = isCalm ? 1 : 0;
  }

  // Known neurons carry on as they were; one that is new to an open page grows in and is wired up in front of you.
  inherit(previous: BrainMood): void {
    this.clock = previous.clock;
    this.born = previous.born;
    this.network.neurons.forEach((neuron, index) => {
      const known = previous.network.neurons[previous.network.indexById.get(neuron.id) ?? -1];
      if (known) {
        Object.assign(neuron, { light: known.light, grow: known.grow, flash: known.flash });
        neuron.offset.copy(known.offset);
      } else if (this.born === 1 && !neuron.isPending) this.welcome(index);
    });
    for (const axon of this.network.axons) axon.grow = this.isArriving(axon.from) || this.isArriving(axon.to) ? 0 : 1;
  }

  setFocus(focus: BrainFocus): void {
    const indexOf = (id: string | null) => this.network.indexById.get(id ?? '') ?? null;
    this.lit = focus.lit ? new Set(focus.lit.flatMap((id) => this.network.indexById.get(id) ?? [])) : null;
    this.deciding = indexOf(focus.deciding);
    this.selected = indexOf(focus.selected);
  }

  // The neurons the camera should look at: the chosen one with its neighbours, or everything the screen lights up.
  subject(): Neuron[] {
    const chosen = this.selected === null ? [...(this.lit ?? [])] : [this.selected, ...this.network.neighbours[this.selected]];
    return chosen.map((index) => this.network.neurons[index]).filter((neuron) => !neuron.isPending);
  }

  fire(agentId: string, noteIds: string[]): void {
    const { neurons, indexById } = this.network;
    const from = indexById.get(agentId);
    if (from === undefined) return;
    const told = new Set([from]);
    this.told = told;
    neurons[from].flash = 1;
    const targets = noteIds.flatMap((id) => indexById.get(id) ?? []);
    targets.forEach((target, order) => {
      this.at(DELIVERY.first + order * DELIVERY.every, () => {
        const [start, end] = [spotOf(neurons[from]), spotOf(neurons[target])];
        const onHit = () => {
          neurons[target].flash = 1;
          told.add(target);
        };
        const { power, width, twigs, life } = DELIVERY;
        this.strike([start, start.clone().lerp(end, DELIVERY.bendAt).add(DELIVERY.bend), end], { at: this.clock, power, width, twigs, life, onHit });
      });
    });
    this.at(DELIVERY.seconds, () => {
      if (this.told === told) this.told = null;
    });
  }

  update(seconds: number): void {
    this.clock += seconds;
    this.born = Math.min(1, this.born + seconds / BIRTH_SECONDS);
    const due = this.moments.filter((moment) => moment.at <= this.clock);
    this.moments = this.moments.filter((moment) => moment.at > this.clock);
    for (const moment of due) moment.run();
    this.network.neurons.forEach((neuron, index) => this.updateNeuron(neuron, index, seconds));
    this.updateAxons(seconds);
    if (this.isCalm) return;
    if (this.clock > this.nextBeat) this.beat();
    if (this.clock > this.nextCorona) this.crackle();
  }

  private strike(path: Vector3[] | (() => Vector3[]), options: Parameters<Lightning['strike']>[1]): void {
    if (this.isCalm) options.onHit?.();
    else this.lightning.strike(path, options);
  }

  private at(delay: number, run: () => void): void {
    this.moments.push({ at: this.clock + delay, run });
  }

  private isArriving(index: number): boolean {
    return this.network.neurons[index].grow === 0;
  }

  private welcome(index: number): void {
    const { neurons, neighbours } = this.network;
    neurons[index].flash = 1;
    neighbours[index].forEach((other, order) => {
      this.at(ARRIVAL.first + order * ARRIVAL.every, () => {
        const { hold, power, width, twigs } = ARRIVAL;
        const onHit = () => {
          neurons[index].flash = 1;
          neurons[other].flash = ARRIVAL.flash;
        };
        this.strike(() => [spotOf(neurons[other]), spotOf(neurons[index])], { at: this.clock, hold, power, width, twigs, onHit });
      });
    });
  }

  private goalLight(neuron: Neuron, index: number): number {
    if (index === this.hovered || index === this.selected) return LIGHT.chosen;
    if (index === this.deciding) return LIGHT.deciding;
    if (this.told) return this.told.has(index) ? LIGHT.told : LIGHT.dimmed;
    if (this.lit) {
      if (!this.lit.has(index) || neuron.isPending) return LIGHT.unlit;
      return neuron.isProject ? LIGHT.project : LIGHT.lit;
    }
    if (neuron.isDone) return LIGHT.done;
    return neuron.isPending ? LIGHT.pending : LIGHT.rest;
  }

  private updateNeuron(neuron: Neuron, index: number, seconds: number): void {
    const begin = ((BIRTH.front - neuron.home.z) / BIRTH.depth) * BIRTH.spread;
    const size = Math.min(1, Math.max(0, (this.born - begin) / BIRTH.length));
    neuron.grow = this.born === 1 ? ease(neuron.grow, 1, { speed: SPEED.grow, seconds }) : size;
    neuron.flash *= Math.exp(-FLASH_FADE * seconds);
    const speed = neuron.flash > FLASH_FAST ? SPEED.flashLight : SPEED.light;
    neuron.light = ease(neuron.light, this.goalLight(neuron, index) + neuron.flash * LIGHT.flash, { speed, seconds });
    if (neuron.away) neuron.offset.lerp(neuron.away, 1 - Math.exp(-SPEED.travel * seconds));
  }

  private updateAxons(seconds: number): void {
    const { neurons, axons } = this.network;
    const isSettled = (neuron: Neuron) => !neuron.isPending && neuron.offset.lengthSq() < SETTLED;
    for (const axon of axons) {
      const isOn = isSettled(neurons[axon.from]) && isSettled(neurons[axon.to]) && this.born > BIRTH.axons;
      const isChosen = axon.from === this.selected || axon.to === this.selected;
      axon.grow = ease(axon.grow, isOn ? AXON_LIGHT.full : 0, { speed: SPEED.axonGrow, seconds });
      axon.light = ease(axon.light, isChosen ? AXON_LIGHT.chosen : 0, { speed: SPEED.axonLight, seconds });
      axon.base = ease(axon.base, this.lit || this.told ? AXON_LIGHT.quiet : 1, { speed: SPEED.axonLight, seconds });
    }
  }

  // Now and then a signal runs between two lit neurons that really are linked.
  private beat(): void {
    this.nextBeat = this.clock + BEAT.seconds;
    if (this.told) return;
    const { neurons, axons, neighbours } = this.network;
    const active = this.selected === null ? this.lit : new Set([this.selected, ...neighbours[this.selected]]);
    if (!active) return;
    const live = axons.filter((axon) => axon.grow > 1 && active.has(axon.from) && active.has(axon.to));
    if (live.length === 0) return;
    const axon = live[Math.floor(Math.random() * live.length)];
    const { power, twigs, life } = BEAT;
    const onHit = () => {
      neurons[axon.to].flash = Math.max(neurons[axon.to].flash, BEAT.flash);
    };
    this.strike(axon.curve, { at: this.clock, power, twigs, life, onHit });
  }

  private crackle(): void {
    this.nextCorona = this.clock + CORONA.seconds;
    this.network.neurons.forEach((neuron, index) => {
      const isExcited = [this.selected, this.hovered, this.deciding].includes(index) || neuron.flash > FLASH_CORONA;
      if (!isExcited) return;
      const lean = new Vector3(Math.random() - HALF, Math.random() - HALF, Math.random() - HALF).normalize();
      const start = spotOf(neuron).addScaledVector(lean, neuron.size * CORONA.start);
      const end = spotOf(neuron).addScaledVector(lean, neuron.size * (CORONA.reach + Math.random() * CORONA.reachRange));
      const { lead, life, power, width } = CORONA;
      this.strike([start, end], { at: this.clock, lead, life, power, width, twigs: 1, jitter: neuron.size * CORONA.jitter, isLoose: true });
    });
  }
}
