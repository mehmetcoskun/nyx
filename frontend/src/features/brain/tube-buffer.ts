import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { AXES } from '@/lib/constants';

// `tag` gives each ring its owner's number and how far along it is.
type Tube = { points: Vector3[]; radii: number[]; sides: number; tag: (along: number) => [number, number] };

const FIRST_SIDE = new Vector3(0.3, 1, 0.2);
const FALLBACK_LEAN = 0.1;
const TINY = 1e-6;

// Many tapered tubes in one mesh. The centre and the normal stay apart so the shader can let a tube grow and breathe.
export class TubeBuffer {
  private positions: number[] = [];
  private normals: number[] = [];
  private tags: number[] = [];
  private triangles: number[] = [];

  get ringTags(): readonly number[] {
    return this.tags;
  }

  add({ points, radii, sides, tag }: Tube): void {
    const base = this.positions.length / AXES;
    let side = FIRST_SIDE.clone();
    points.forEach((point, ring) => {
      const forward = (points[ring + 1] ?? point).clone().sub(points[ring - 1] ?? point);
      forward.normalize();
      side = side.clone().addScaledVector(forward, -side.dot(forward));
      if (side.lengthSq() < TINY) side.set(forward.y, -forward.x, FALLBACK_LEAN);
      side.normalize();
      const up = forward.clone().cross(side);
      const [owner, along] = tag(ring / (points.length - 1));
      for (let step = 0; step < sides; step += 1) {
        const angle = (step / sides) * 2 * Math.PI;
        const normal = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
        this.positions.push(point.x, point.y, point.z);
        this.normals.push(normal.x, normal.y, normal.z);
        this.tags.push(owner, along, radii[ring]);
        if (ring > 0) this.joinRings(base + ring * sides, step, sides);
      }
    });
  }

  toGeometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, AXES));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, AXES));
    geometry.setAttribute('dat', new Float32BufferAttribute(this.tags, AXES));
    geometry.setIndex(this.triangles);
    return geometry;
  }

  private joinRings(start: number, step: number, sides: number): void {
    const next = (step + 1) % sides;
    const before = start - sides;
    this.triangles.push(before + step, start + step, before + next, start + step, start + next, before + next);
  }
}
