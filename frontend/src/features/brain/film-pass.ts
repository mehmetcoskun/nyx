import {
  HalfFloatType,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type Camera,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { BLUR_SHADER, FILM_SHADER } from './shaders';

const SHRINKS = [2, 6, 16];
const SMOOTHING = 4;
const BRIGHT = 0.62;
const BLUR_STEP = 1.3;
const GRAIN_LOOP = 10;
const FLAT = { depthTest: false, depthWrite: false };

function newTarget(samples: number): WebGLRenderTarget {
  return new WebGLRenderTarget(2, 2, { type: HalfFloatType, samples });
}

// Light bleeding around bright parts: three smaller, blurred copies of the picture are added back.
export class FilmPass {
  private readonly renderer: WebGLRenderer;
  private readonly full = newTarget(SMOOTHING);
  private readonly copies = SHRINKS.map((shrink) => ({ shrink, across: newTarget(0), result: newTarget(0) }));
  private readonly blurInput = { uImage: { value: this.full.texture }, uStep: { value: new Vector2() }, uCut: { value: 0 } };
  private readonly time = { value: 0 };
  private readonly blur = new ShaderMaterial({ ...BLUR_SHADER, ...FLAT, uniforms: this.blurInput });
  private readonly film: ShaderMaterial;
  private readonly quad = new Mesh(new PlaneGeometry(2, 2), this.blur);
  private readonly room = new Scene();
  private readonly lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    const [near, middle, wide] = this.copies.map((copy) => ({ value: copy.result.texture }));
    const uniforms = { uImage: { value: this.full.texture }, uNear: near, uMiddle: middle, uWide: wide, uTime: this.time };
    this.film = new ShaderMaterial({ ...FILM_SHADER, ...FLAT, uniforms });
    this.quad.frustumCulled = false;
    this.room.add(this.quad);
  }

  resize(width: number, height: number): void {
    this.full.setSize(width, height);
    for (const { shrink, across, result } of this.copies) {
      const size = [width, height].map((side) => Math.max(2, Math.round(side / shrink)));
      across.setSize(size[0], size[1]);
      result.setSize(size[0], size[1]);
    }
  }

  render(scene: Scene, camera: Camera, clock: number): void {
    this.renderer.setRenderTarget(this.full);
    this.renderer.setClearColor(0, 0);
    this.renderer.clear();
    this.renderer.render(scene, camera);
    let source = this.full.texture;
    this.copies.forEach(({ across, result }, order) => {
      this.blurInto(across, source, { cut: order === 0 ? BRIGHT : 0, isAcross: true });
      this.blurInto(result, across.texture, { cut: 0, isAcross: false });
      source = result.texture;
    });
    this.time.value = clock % GRAIN_LOOP;
    this.paint(this.film, null);
  }

  dispose(): void {
    for (const target of [this.full, ...this.copies.flatMap(({ across, result }) => [across, result])]) target.dispose();
    this.quad.geometry.dispose();
    this.blur.dispose();
    this.film.dispose();
  }

  private blurInto(target: WebGLRenderTarget, source: Texture, { cut, isAcross }: { cut: number; isAcross: boolean }): void {
    this.blurInput.uImage.value = source;
    this.blurInput.uCut.value = cut;
    this.blurInput.uStep.value.set(isAcross ? BLUR_STEP / target.width : 0, isAcross ? 0 : BLUR_STEP / target.height);
    this.paint(this.blur, target);
  }

  private paint(material: ShaderMaterial, target: WebGLRenderTarget | null): void {
    this.quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.room, this.lens);
  }
}
