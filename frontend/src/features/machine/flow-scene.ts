import { ease } from '@/features/brain/ease';
import { REDUCED_MOTION } from '@/lib/constants';
import { layoutFlow, type FlowLayout, type FlowRow } from './flow-layout';
import { paintBand, paintBar, paintBolt } from './flow-paint';
import type { Side } from './machine-rows';

const SIDES: Side[] = ['agents', 'general'];
const TOP = 30;
const BAR = 9;
const LABEL_WIDTH = 270;
const HUB_AT = 0.36;
const LABEL_LIFT = 28;
const LABEL_GAP = 6;
const SPEED = 3.2;
const LONGEST_FRAME = 0.1;
const SHARPEST = 2;
const MS_PER_SECOND = 1000;
const STRENGTH = { agents: 0.24, general: 0.13, picked: 0.2 };
const HUB_SEED = 3;
const ROW_SEED = 11;

// Draws the bands on a canvas and carries the page's own labels to where the bands end.
export class FlowScene {
  private readonly box: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D | null;
  private readonly isCalm = matchMedia(REDUCED_MOTION).matches;
  private rows: FlowRow[] = [];
  private shown = new Map<string, { value: number; middle: number | null }>();
  private labels = new Map<string, HTMLElement>();
  private picked = '';
  private measure = '';
  private frame = 0;
  private last = 0;

  constructor(box: HTMLElement, canvas: HTMLCanvasElement) {
    this.box = box;
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.frame = requestAnimationFrame(this.draw);
  }

  // A new measure has another unit, so its values are shown at once instead of growing from the old ones.
  update(rows: FlowRow[], { picked, measure }: { picked: string; measure: string }): void {
    const isSame = measure === this.measure;
    this.measure = measure;
    this.rows = rows;
    this.picked = picked;
    this.shown = new Map(
      rows.map((row) => {
        const before = this.shown.get(row.id);
        return [row.id, { value: isSame && before ? before.value : row.value, middle: before?.middle ?? null }];
      }),
    );
    this.labels = new Map([...this.box.querySelectorAll<HTMLElement>('[data-flow]')].map((label) => [label.dataset['flow'] ?? '', label]));
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
  }

  private readonly draw = (now: number): void => {
    this.frame = requestAnimationFrame(this.draw);
    const seconds = Math.min(LONGEST_FRAME, (now - this.last) / MS_PER_SECOND);
    this.last = now;
    const { clientWidth: width, clientHeight: height } = this.box;
    if (!this.context || width === 0 || this.rows.length === 0) return;
    this.fit(width, height);
    this.context.clearRect(0, 0, width, height);
    const layout = this.settle(layoutFlow(this.easedRows(seconds), { height, top: TOP }), seconds);
    this.paint(this.context, layout, { hub: width * HUB_AT, end: width - LABEL_WIDTH, seconds: now / MS_PER_SECOND });
  };

  private fit(width: number, height: number): void {
    const ratio = Math.min(SHARPEST, devicePixelRatio);
    if (this.canvas.width === Math.round(width * ratio) && this.canvas.height === Math.round(height * ratio)) return;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.context?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  private easedRows(seconds: number): FlowRow[] {
    return this.rows.map((row) => {
      const shown = this.shown.get(row.id);
      if (!shown) return row;
      shown.value = this.isCalm ? row.value : ease(shown.value, row.value, { speed: SPEED, seconds });
      return { ...row, value: shown.value };
    });
  }

  // Rows that change places glide there instead of jumping under the pointer.
  private settle(layout: FlowLayout, seconds: number): FlowLayout {
    const bands = layout.bands.map((band) => {
      const shown = this.shown.get(band.id);
      if (!shown) return band;
      shown.middle = this.isCalm || shown.middle === null ? band.middle : ease(shown.middle, band.middle, { speed: SPEED, seconds });
      const moved = shown.middle - band.middle;
      return { ...band, middle: shown.middle, to: { ...band.to, top: band.to.top + moved } };
    });
    return { ...layout, bands };
  }

  private paint(context: CanvasRenderingContext2D, layout: FlowLayout, at: { hub: number; end: number; seconds: number }): void {
    const whole = layout.source.agents.height + layout.source.general.height || 1;
    for (const side of SIDES) {
      paintBand(context, side, { left: BAR, right: at.hub, from: layout.source[side], to: layout.hub[side] }, STRENGTH[side]);
      paintBar(context, side, { left: 0, width: BAR, ...layout.source[side] });
      paintBar(context, side, { left: at.hub, width: BAR, ...layout.hub[side] });
    }
    this.move('all', '0px', layout.source.agents.top - LABEL_LIFT);
    // Each side's name sits on the outer side of its band, where no curve passes.
    const beforeHub = `calc(${Math.round(at.hub + BAR)}px - 100%)`;
    this.move('agents', beforeHub, layout.hub.agents.top - LABEL_LIFT);
    this.move('general', beforeHub, layout.hub.general.top + layout.hub.general.height + LABEL_GAP);
    for (const band of layout.bands) {
      const strength = STRENGTH[band.side] + (band.id === this.picked ? STRENGTH.picked : 0);
      paintBand(context, band.side, { left: at.hub + BAR, right: at.end, from: band.from, to: band.to }, strength);
      paintBar(context, band.side, { left: at.end, width: BAR, ...band.to });
      this.move(band.id, `${Math.round(at.end + BAR + LABEL_GAP)}px`, band.middle);
    }
    if (this.isCalm) return;
    const { source, hub } = layout;
    paintBolt(
      context,
      { left: BAR, right: at.hub, from: source.agents, to: hub.agents },
      { load: source.agents.height / whole, seed: HUB_SEED, seconds: at.seconds },
    );
    layout.bands.forEach((band, index) => {
      if (band.side !== 'agents') return;
      const path = { left: at.hub + BAR, right: at.end, from: band.from, to: band.to };
      paintBolt(context, path, { load: band.from.height / whole, seed: index + ROW_SEED, seconds: at.seconds });
    });
  }

  private move(id: string, left: string, top: number): void {
    const label = this.labels.get(id);
    if (label) label.style.translate = `${left} ${Math.round(top)}px`;
  }
}
