import { LinearSRGBColorSpace, Scene, WebGLRenderer } from 'three';
import type { MemoryGraph } from '@/lib/api-types';
import { REDUCED_MOTION } from '@/lib/constants';
import { BrainCamera, type Size } from './brain-camera';
import { RESTING, type BrainFocus } from './brain-focus';
import { BrainLabels } from './brain-labels';
import { BrainMood } from './brain-mood';
import { buildCortex, FLASH_COUNT } from './cortex';
import { FilmPass } from './film-pass';
import { Lightning } from './lightning';
import { NetworkMesh } from './network-mesh';
import { buildNetwork, type Network } from './neurons';

type BrainEvents = { onOpen: (id: string) => void; onMiss: () => void };
type Living = { network: Network; mesh: NetworkMesh; mood: BrainMood };

const MAX_PIXEL_RATIO = 1.75;
const GLOW_SCALE = 0.55;
const MAX_FRAME_SECONDS = 0.05;
const MILLISECONDS = 1000;
const REACH = { hover: 22, click: 26 };
const CLICK_MOVEMENT = 7;
// Neurons outside the open project are drawn darker than this and cannot be picked.
const VISIBLE_LIGHT = 0.2;
const LABEL_SPACE = { width: 460, height: 320 };
const FLASH_SHOWN = 0.03;

export class BrainScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly events: BrainEvents;
  private readonly renderer: WebGLRenderer;
  private readonly film: FilmPass;
  private readonly labels: BrainLabels;
  private readonly isCalm = matchMedia(REDUCED_MOTION).matches;
  private readonly scene = new Scene();
  private readonly camera = new BrainCamera();
  private readonly cortex = buildCortex();
  private readonly lightning = new Lightning();
  private readonly listening = new AbortController();
  private living: Living | null = null;
  private focus: BrainFocus = RESTING;
  private size: Size = { width: 0, height: 0 };
  private pointer: { left: number; top: number } | null = null;
  private moved = 0;
  private frame = 0;
  private lastTime = performance.now();

  constructor(canvas: HTMLCanvasElement, labels: HTMLElement, events: BrainEvents) {
    this.canvas = canvas;
    this.events = events;
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.film = new FilmPass(this.renderer);
    this.labels = new BrainLabels(labels);
    this.scene.add(this.cortex.group, this.lightning.mesh);
    this.listen();
    this.frame = requestAnimationFrame(this.tick);
  }

  setGraph(graph: MemoryGraph, agents: string[]): void {
    const network = buildNetwork(graph, agents);
    const mesh = new NetworkMesh(network);
    const mood = new BrainMood(network, this.lightning, this.isCalm);
    if (this.living) {
      mood.inherit(this.living.mood);
      this.scene.remove(this.living.mesh.group);
      this.living.mesh.dispose();
    }
    mood.setFocus(this.focus);
    this.scene.add(mesh.group);
    this.living = { network, mesh, mood };
    this.size = { width: 0, height: 0 };
  }

  setFocus(focus: BrainFocus): void {
    this.focus = focus;
    this.living?.mood.setFocus(focus);
  }

  fire(agent: string, noteIds: string[]): void {
    this.living?.mood.fire(agent, noteIds);
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.listening.abort();
    this.living?.mesh.dispose();
    this.cortex.dispose();
    this.lightning.dispose();
    this.film.dispose();
    this.renderer.dispose();
  }

  private readonly tick = (time: number): void => {
    this.frame = requestAnimationFrame(this.tick);
    const seconds = Math.min(MAX_FRAME_SECONDS, Math.max(0, (time - this.lastTime) / MILLISECONDS));
    this.lastTime = time;
    this.fit();
    const { living, size, focus } = this;
    if (!living || size.width === 0) return;
    const { mood, mesh } = living;
    mood.update(seconds);
    const isStill = mood.hovered !== null || this.isCalm;
    const subject = mood.told ? [] : mood.subject();
    this.camera.update({ seconds, clock: mood.clock, size, focus, subject, isStill });
    this.lightUpCortex(living);
    mesh.sync(mood.clock);
    this.lightning.update(mood.clock, this.camera.lens);
    this.film.render(this.scene, this.camera.lens, mood.clock);
    this.labels.update(this.named(living), this.camera, size);
  };

  private fit(): void {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (width === 0 || height === 0 || (width === this.size.width && height === this.size.height)) return;
    this.size = { width, height };
    const ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.film.resize(Math.round(width * ratio), Math.round(height * ratio));
    if (this.living) this.living.mesh.glowScale.value = height * ratio * GLOW_SCALE;
  }

  private lightUpCortex({ network, mood }: Living): void {
    this.cortex.grow.value = mood.born;
    const hot = network.neurons.filter((neuron) => neuron.flash > FLASH_SHOWN).sort((left, right) => right.flash - left.flash);
    const shown = hot.slice(0, FLASH_COUNT);
    this.cortex.flashes.forEach((flash, index) => {
      const neuron = shown[index];
      if (neuron) flash.set(neuron.home.x + neuron.offset.x, neuron.home.y + neuron.offset.y, neuron.home.z + neuron.offset.z, neuron.flash);
      else flash.w = 0;
    });
  }

  private named({ network, mood }: Living) {
    const isRoomy = this.size.width > LABEL_SPACE.width && this.size.height > LABEL_SPACE.height;
    const indexes = new Set([mood.hovered, ...(isRoomy && mood.told ? mood.told : [])]);
    return [...indexes].flatMap((index) => (index === null || index === mood.selected ? [] : [network.neurons[index]]));
  }

  private pick(left: number, top: number, reach: number): number | null {
    let best: number | null = null;
    let closest = reach;
    this.living?.network.neurons.forEach((neuron, index) => {
      if (neuron.light < VISIBLE_LIGHT) return;
      const spot = this.camera.project(neuron, this.size);
      const distance = Math.hypot(spot.left - left, spot.top - top);
      if (!spot.isInFront || distance >= closest) return;
      closest = distance;
      best = index;
    });
    return best;
  }

  private listen(): void {
    const { signal } = this.listening;
    const { canvas } = this;
    canvas.addEventListener('pointerdown', (event) => this.press(event), { signal });
    canvas.addEventListener('pointermove', (event) => this.move(event), { signal });
    canvas.addEventListener('pointerup', (event) => this.lift(event), { signal });
    canvas.addEventListener('pointercancel', () => this.release(), { signal });
    canvas.addEventListener('pointerleave', () => this.hover(null), { signal });
  }

  private press(event: PointerEvent): void {
    this.canvas.setPointerCapture(event.pointerId);
    this.pointer = { left: event.offsetX, top: event.offsetY };
    this.moved = 0;
    this.camera.isHeld = true;
  }

  private move(event: PointerEvent): void {
    const { pointer } = this;
    if (!pointer) {
      this.hover(this.pick(event.offsetX, event.offsetY, REACH.hover));
      return;
    }
    const across = event.offsetX - pointer.left;
    const down = event.offsetY - pointer.top;
    this.pointer = { left: event.offsetX, top: event.offsetY };
    this.moved += Math.abs(across) + Math.abs(down);
    this.camera.drag(across, down, this.living?.mood.clock ?? 0);
  }

  private lift(event: PointerEvent): void {
    this.release();
    if (this.moved >= CLICK_MOVEMENT) return;
    const hit = this.pick(event.offsetX, event.offsetY, REACH.click);
    const neuron = hit === null ? null : this.living?.network.neurons[hit];
    if (neuron) this.events.onOpen(neuron.id);
    else this.events.onMiss();
  }

  private release(): void {
    this.pointer = null;
    this.camera.isHeld = false;
  }

  private hover(index: number | null): void {
    if (this.living) this.living.mood.hovered = index;
    this.canvas.style.cursor = index === null ? 'grab' : 'pointer';
  }
}
