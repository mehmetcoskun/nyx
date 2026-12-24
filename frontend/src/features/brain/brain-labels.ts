import type { BrainCamera, Size } from './brain-camera';
import type { Neuron } from './neurons';

const POOL_SIZE = 14;
const EDGE = 6;
const LINE_HEIGHT = 20;
const RISE = 10;
const GAP = { base: 7, least: 6, perSize: 1.1 };
const GROWN = 0.6;
const LABEL_CLASS =
  'absolute top-0 left-0 max-w-[260px] truncate text-[13px] font-semibold text-ink-soft opacity-0 transition-opacity [text-shadow:0_0_5px_#000,0_0_3px_#000]';

type Box = { left: number; top: number; width: number };

// Names float over the canvas as plain text; the page itself lists the same notes, so these stay out of the way of the pointer.
export class BrainLabels {
  private readonly pool: HTMLSpanElement[];

  constructor(holder: HTMLElement) {
    this.pool = Array.from({ length: POOL_SIZE }, () => {
      const label = document.createElement('span');
      label.className = LABEL_CLASS;
      return label;
    });
    holder.replaceChildren(...this.pool);
  }

  update(neurons: Neuron[], camera: BrainCamera, size: Size): void {
    const taken: Box[] = [];
    this.pool.forEach((label, order) => {
      const neuron = neurons[order];
      if (!neuron) {
        label.style.opacity = '0';
        return;
      }
      if (label.textContent !== neuron.title) label.textContent = neuron.title;
      const { left: across, top: down, distance, isInFront } = camera.project(neuron, size);
      const width = label.offsetWidth;
      const gap = GAP.base + Math.max(GAP.least, (neuron.size * size.height * GAP.perSize) / distance);
      const isTooWide = across + gap + width > size.width - EDGE;
      const left = Math.max(EDGE, isTooWide ? across - gap - width : across + gap);
      const top = Math.min(size.height - LINE_HEIGHT - EDGE, Math.max(EDGE, down - RISE));
      const isCovered = taken.some((box) => Math.abs(box.top - top) < LINE_HEIGHT && left < box.left + box.width && box.left < left + width);
      if (!isCovered) taken.push({ left, top, width });
      label.style.opacity = isInFront && !isCovered && neuron.grow > GROWN ? '1' : '0';
      label.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    });
  }
}
