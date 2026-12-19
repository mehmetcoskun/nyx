import type { Brand } from '#src/studio/brand';
import type { Format } from '#src/studio/formats';
import { escapeXml, wrapWords } from '#src/studio/svg-text';

const GLYPH_WIDTH = 0.55;
const SIZE_SHARE = 0.055;
const MARGIN_SHARE = 0.08;
const PADDING_SHARE = 0.5;
const LINE_HEIGHT = 1.25;
const BOTTOM_SHARE = 0.12;
const BOX_OPACITY = 0.82;
const CORNER = 10;

// A caption box in the brand's colors near the bottom, drawn once per scene and laid over the moving picture.
export function captionSvg(caption: string, brand: Brand, format: Format): string {
  const empty = `<svg xmlns="http://www.w3.org/2000/svg" width="${format.width}" height="${format.height}"/>`;
  if (caption.trim().length === 0) return empty;
  const size = Math.round(Math.min(format.width, format.height) * SIZE_SHARE);
  const margin = Math.round(format.width * MARGIN_SHARE);
  const padding = Math.round(size * PADDING_SHARE);
  const lines = wrapWords(caption, Math.max(1, Math.floor((format.width - margin * 2 - padding * 2) / (size * GLYPH_WIDTH))));
  const boxHeight = Math.round(lines.length * size * LINE_HEIGHT + padding * 2);
  const boxWidth = Math.round(Math.max(...lines.map((line) => line.length)) * size * GLYPH_WIDTH + padding * 2);
  const left = Math.round((format.width - boxWidth) / 2);
  const top = Math.round(format.height * (1 - BOTTOM_SHARE) - boxHeight);
  const text = lines
    .map(
      (line, index) =>
        `<text x="${format.width / 2}" y="${Math.round(top + padding + size * (index + 1) * LINE_HEIGHT - size * (LINE_HEIGHT - 1))}" text-anchor="middle">${escapeXml(line)}</text>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${format.width}" height="${format.height}">
<rect x="${left}" y="${top}" width="${boxWidth}" height="${boxHeight}" rx="${CORNER}" fill="${brand.ink}" fill-opacity="${BOX_OPACITY}"/>
<g font-family="${escapeXml(brand.font)}" font-weight="700" font-size="${size}" fill="${brand.paper}">${text}</g>
</svg>`;
}
