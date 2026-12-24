import {
  AdditiveBlending,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  Vector4,
  type BufferGeometry,
} from 'three';
import { HALF } from '@/lib/constants';
import { foldDepth, hullRadius, smoothStep } from './cortex-shape';
import { noise } from './noise';
import { CORTEX_SHADER } from './shaders';

export const FLASH_COUNT = 8;

const CEREBRUM = { columns: 320, rows: 220, foldDepth: 0.26, gapWidth: 0.055, gapDepth: 0.75, gapStart: -0.25, gapEnd: 0.15 };
const CEREBELLUM = { columns: 200, rows: 240, x: 1.75, y: 0.98, z: 1.25, down: 2.05, back: 2.55 };
const LEAVES = { count: 46, noiseScale: 3, noise: 4, depth: 0.035, notch: 0.12, notchWidth: 0.07, crease: 0.8 };
const STEM = { top: 0.74, bottom: 0.3, height: 2.6, columns: 48, rows: 40, half: 1.3, down: 2.8, forward: 0.75, bend: 1.1 };
const BULGE = { size: 0.3, at: 0.36, spread: 0.018 };
const STEM_FADE = { base: 0.2, amount: 1.19, start: 0.35 };

// Moves a vertex to its place and answers how deep in a groove it is.
type Shape = (vertex: Vector3) => number;

function shapeCerebrum(vertex: Vector3): number {
  const fold = foldDepth(vertex);
  const gap = Math.exp(-((vertex.x / CEREBRUM.gapWidth) ** 2)) * smoothStep(CEREBRUM.gapStart, CEREBRUM.gapEnd, vertex.y);
  vertex.multiplyScalar(hullRadius(vertex) - CEREBRUM.foldDepth * fold - CEREBRUM.gapDepth * gap);
  return Math.max(fold, gap);
}

function shapeCerebellum(vertex: Vector3): number {
  const wobble = noise({ x: vertex.x * LEAVES.noiseScale, y: vertex.y * LEAVES.noiseScale, z: vertex.z * LEAVES.noiseScale });
  const leaf = HALF + HALF * Math.sin(vertex.y * LEAVES.count + wobble * LEAVES.noise);
  const radius = 1 - LEAVES.depth * leaf - LEAVES.notch * Math.exp(-((vertex.x / LEAVES.notchWidth) ** 2));
  vertex.set(vertex.x * CEREBELLUM.x * radius, vertex.y * CEREBELLUM.y * radius - CEREBELLUM.down, vertex.z * CEREBELLUM.z * radius - CEREBELLUM.back);
  return leaf * LEAVES.crease;
}

function shapeStem(vertex: Vector3): number {
  const along = (STEM.half - vertex.y) / STEM.height;
  const bulge = 1 + BULGE.size * Math.exp(-((along - BULGE.at) ** 2) / BULGE.spread);
  vertex.set(vertex.x * bulge, vertex.y - STEM.down, vertex.z * bulge - STEM.forward - along * along * STEM.bend);
  return STEM_FADE.base + STEM_FADE.amount * smoothStep(STEM_FADE.start, 1, along);
}

function sculpt(geometry: BufferGeometry, shape: Shape): BufferGeometry {
  const positions = geometry.getAttribute('position');
  const vertex = new Vector3();
  const creases: number[] = [];
  for (let index = 0; index < positions.count; index += 1) {
    vertex.fromBufferAttribute(positions, index);
    creases.push(shape(vertex));
    positions.setXYZ(index, vertex.x, vertex.y, vertex.z);
  }
  geometry.setAttribute('crease', new Float32BufferAttribute(creases, 1));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildCortex() {
  const flashes = Array.from({ length: FLASH_COUNT }, () => new Vector4());
  const grow = { value: 0 };
  const material = new ShaderMaterial({
    ...CORTEX_SHADER,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uGrow: grow, uFlash: { value: flashes } },
  });
  const geometries = [
    sculpt(new SphereGeometry(1, CEREBRUM.columns, CEREBRUM.rows), shapeCerebrum),
    sculpt(new SphereGeometry(1, CEREBELLUM.columns, CEREBELLUM.rows), shapeCerebellum),
    sculpt(new CylinderGeometry(STEM.top, STEM.bottom, STEM.height, STEM.columns, STEM.rows, true), shapeStem),
  ];
  const group = new Group();
  for (const geometry of geometries) group.add(new Mesh(geometry, material));
  const dispose = () => {
    for (const geometry of geometries) geometry.dispose();
    material.dispose();
  };
  return { group, grow, flashes, dispose };
}
