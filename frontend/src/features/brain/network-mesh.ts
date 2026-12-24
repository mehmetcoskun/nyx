import {
  AdditiveBlending,
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  FloatType,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Points,
  RGBAFormat,
  ShaderMaterial,
  type IUniform,
} from 'three';
import { AXES } from '@/lib/constants';
import { growDendrites } from './dendrites';
import type { Axon, Network, Neuron } from './neurons';
import { AXON_SHADER, BODY_SHADER, CELL_SHADER, GLOW_SHADER } from './shaders';
import { TubeBuffer } from './tube-buffer';

const CHANNELS = 4;
const BODY_DETAIL = 4;
const AXON = { sides: 4, radius: 0.013, flare: 0.02, power: 1.5, middle: 0.5 };
const GLASS = { transparent: true, depthWrite: false, blending: AdditiveBlending };

type Uniforms = Record<string, IUniform>;

function dataTexture(data: Float32Array<ArrayBuffer>, width: number, height: number): DataTexture {
  const texture = new DataTexture(data, width, height, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}

function buildCells(neurons: Neuron[], uniforms: Uniforms): Mesh {
  return new Mesh(growDendrites(neurons).toGeometry(), new ShaderMaterial({ ...CELL_SHADER, ...GLASS, uniforms }));
}

function buildBodies(neurons: Neuron[], uniforms: Uniforms): Mesh {
  const ball = new IcosahedronGeometry(1, BODY_DETAIL);
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', ball.getAttribute('position'));
  geometry.setAttribute('normal', ball.getAttribute('normal'));
  geometry.setAttribute('home', new InstancedBufferAttribute(new Float32Array(neurons.flatMap((neuron) => neuron.home.toArray())), AXES));
  geometry.setAttribute('dat', new InstancedBufferAttribute(new Float32Array(neurons.flatMap((neuron, index) => [index, neuron.size])), 2));
  geometry.instanceCount = neurons.length;
  return new Mesh(geometry, new ShaderMaterial({ ...BODY_SHADER, uniforms }));
}

function buildGlow(neurons: Neuron[], uniforms: Uniforms): Points {
  const homes = neurons.flatMap((neuron) => neuron.home.toArray());
  const tags = neurons.flatMap((neuron, index) => [index, neuron.size]);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(homes, AXES));
  geometry.setAttribute('dat', new Float32BufferAttribute(tags, 2));
  return new Points(geometry, new ShaderMaterial({ ...GLOW_SHADER, ...GLASS, uniforms }));
}

function buildAxons(axons: Axon[], uniforms: Uniforms): Mesh {
  const tubes = new TubeBuffer();
  axons.forEach((axon, index) => {
    const last = axon.curve.length - 1;
    const radii = axon.curve.map((_, step) => AXON.radius + AXON.flare * Math.abs(step / last - AXON.middle) ** AXON.power);
    tubes.add({ points: axon.curve, radii, sides: AXON.sides, tag: (along) => [index, along] });
  });
  const ends = tubes.ringTags.flatMap((tag, index) => (index % AXES === 0 ? [axons[tag].from, axons[tag].to] : []));
  const geometry = tubes.toGeometry();
  geometry.setAttribute('ends', new Float32BufferAttribute(ends, 2));
  return new Mesh(geometry, new ShaderMaterial({ ...AXON_SHADER, ...GLASS, uniforms }));
}

// Draws one network; its living values travel to the shaders in two small textures.
export class NetworkMesh {
  readonly group = new Group();
  readonly glowScale = { value: 1 };
  private readonly network: Network;
  private readonly state: Float32Array<ArrayBuffer>;
  private readonly wire: Float32Array<ArrayBuffer>;
  private readonly textures: DataTexture[];
  private readonly time = { value: 0 };
  private readonly meshes: (Mesh | Points)[];

  constructor(network: Network) {
    this.network = network;
    const { neurons, axons } = network;
    const wireWidth = Math.max(1, axons.length);
    this.state = new Float32Array(neurons.length * 2 * CHANNELS);
    this.wire = new Float32Array(wireWidth * CHANNELS);
    this.textures = [dataTexture(this.state, neurons.length, 2), dataTexture(this.wire, wireWidth, 1)];
    const shared = { uState: { value: this.textures[0] }, uTime: this.time };
    this.meshes = [
      buildAxons(axons, { ...shared, uWire: { value: this.textures[1] } }),
      buildCells(neurons, shared),
      buildBodies(neurons, shared),
      buildGlow(neurons, { ...shared, uScale: this.glowScale }),
    ];
    // Neurons move inside the shader, so their stored bounds say nothing about what is on screen.
    for (const mesh of this.meshes) mesh.frustumCulled = false;
    this.group.add(...this.meshes);
  }

  sync(clock: number): void {
    const { neurons, axons } = this.network;
    this.time.value = clock;
    neurons.forEach((neuron, index) => {
      this.state.set([neuron.light, neuron.grow], index * CHANNELS);
      this.state.set([neuron.offset.x, neuron.offset.y, neuron.offset.z], (neurons.length + index) * CHANNELS);
    });
    axons.forEach((axon, index) => this.wire.set([axon.light, axon.grow, axon.base], index * CHANNELS));
    for (const texture of this.textures) texture.needsUpdate = true;
  }

  dispose(): void {
    for (const mesh of this.meshes) {
      mesh.geometry.dispose();
      for (const material of [mesh.material].flat()) material.dispose();
    }
    for (const texture of this.textures) texture.dispose();
  }
}
