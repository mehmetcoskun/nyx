import { PerspectiveCamera, Vector3 } from 'three';
import { HALF } from '@/lib/constants';
import type { BrainFocus } from './brain-focus';
import { ease } from './ease';
import type { Neuron } from './neurons';

const LENS = { angle: 36, near: 0.1, far: 100 };
const START = { turn: 0.95, tilt: 0.1, far: 24, eye: new Vector3(0, -0.8, 0) };
const REST = { height: -0.7, deciding: 1.2 };
const DISTANCE = { small: 12.5, whole: 16.2, deciding: 19, narrow: 1.18 };
const CLOSE = { base: 9.5, perWidth: 1.5, most: 15.5, inward: 0.75 };
const ROOMY_HEIGHT = 320;
const DRAG = { turn: 0.006, tilt: 0.005, turnFade: 3.5, tiltFade: 5 };
const TILT = { least: -0.9, most: 1.25 };
const IDLE = { after: 2, speed: 0.06 };
const SPEED = { far: 2.6, eye: 3, place: 3 };

export type Size = { width: number; height: number };
type CameraFrame = { seconds: number; clock: number; size: Size; focus: BrainFocus; subject: Neuron[]; isStill: boolean };
type Screen = { left: number; top: number; distance: number; isInFront: boolean };

export class BrainCamera {
  readonly lens = new PerspectiveCamera(LENS.angle, 1, LENS.near, LENS.far);
  isHeld = false;
  private turn = START.turn;
  private tilt = START.tilt;
  private far = START.far;
  private spin = 0;
  private rise = 0;
  private touchedAt = 0;
  private place: [number, number] | null = null;
  private readonly eye = START.eye.clone();

  drag(across: number, down: number, clock: number): void {
    this.spin = -across * DRAG.turn;
    this.rise = down * DRAG.tilt;
    this.turn += this.spin;
    this.tilt += this.rise;
    this.touchedAt = clock;
  }

  project(neuron: Neuron, { width, height }: Size): Screen {
    const point = neuron.home.clone().add(neuron.offset);
    const distance = this.lens.position.distanceTo(point);
    point.project(this.lens);
    return { left: (point.x * HALF + HALF) * width, top: (HALF - point.y * HALF) * height, distance, isInFront: point.z < 1 };
  }

  update({ seconds, clock, size, focus, subject, isStill }: CameraFrame): void {
    if (!this.isHeld) this.glide(seconds, isStill || clock - this.touchedAt < IDLE.after);
    this.tilt = Math.min(TILT.most, Math.max(TILT.least, this.tilt));
    const isRoomy = size.height > ROOMY_HEIGHT;
    const isDeciding = focus.deciding !== null && isRoomy;
    const middle = new Vector3(0, REST.height, isDeciding ? REST.deciding : 0);
    let distance = DISTANCE.small;
    if (isRoomy) distance = isDeciding ? DISTANCE.deciding : DISTANCE.whole;
    distance *= Math.max(1, (DISTANCE.narrow * size.height) / size.width);
    if (subject.length > 0) {
      middle.set(0, 0, 0);
      for (const neuron of subject) middle.addScaledVector(neuron.home, 1 / subject.length);
      const spread = Math.max(...subject.map((neuron) => neuron.home.distanceTo(middle)));
      middle.multiplyScalar(CLOSE.inward);
      distance = Math.min(CLOSE.most, CLOSE.base + spread * CLOSE.perWidth);
    }
    this.far = ease(this.far, focus.distance ?? distance, { speed: SPEED.far, seconds });
    this.eye.lerp(middle, 1 - Math.exp(-SPEED.eye * seconds));
    this.aim(size, focus.place, seconds);
  }

  private glide(seconds: number, isWaiting: boolean): void {
    this.spin *= Math.exp(-DRAG.turnFade * seconds);
    this.rise *= Math.exp(-DRAG.tiltFade * seconds);
    this.turn += this.spin + (isWaiting ? 0 : seconds * IDLE.speed);
    this.tilt += this.rise;
  }

  private aim({ width, height }: Size, goal: [number, number], seconds: number): void {
    const last = this.place ?? goal;
    const place: [number, number] = [ease(last[0], goal[0], { speed: SPEED.place, seconds }), ease(last[1], goal[1], { speed: SPEED.place, seconds })];
    this.place = place;
    const flat = Math.cos(this.tilt) * this.far;
    this.lens.position.set(Math.sin(this.turn) * flat, Math.sin(this.tilt) * this.far, Math.cos(this.turn) * flat).add(this.eye);
    this.lens.lookAt(this.eye);
    this.lens.aspect = width / height;
    this.lens.setViewOffset(width, height, (HALF - place[0]) * width, (HALF - place[1]) * height, width, height);
    this.lens.updateMatrixWorld();
  }
}
