import type { Brand } from './brand';
import type { Format } from './formats';

export type CoverText = { title: string; subtitle: string };

// Average glyph width of a bold sans as a share of its size; enough to wrap lines without measuring fonts.
const GLYPH_WIDTH = 0.56;
const MAX_LINES = 3;
const TITLE_SHARE = 0.11;
const MIN_TITLE_SHARE = 0.06;
const MARGIN_SHARE = 0.07;
const LINE_HEIGHT = 1.12;
const SUBTITLE_RATIO = 0.42;
const SCRIM_OPACITY = 0.78;
const SUBTITLE_GAP = 1.4;
const RULE_WIDTH = 1.2;
const RULE_MIN_HEIGHT = 4;
const RULE_HEIGHT_DIVISOR = 12;

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function wrap(text: string, size: number, width: number): string[] {
  const perLine = Math.max(1, Math.floor(width / (size * GLYPH_WIDTH)));
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= perLine) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

// The title shrinks until it fits in three lines, so long titles never run off the cover.
function fitTitle(title: string, format: Format, width: number): { size: number; lines: string[] } {
  const short = Math.min(format.width, format.height);
  let size = Math.round(short * TITLE_SHARE);
  let lines = wrap(title, size, width);
  while (lines.length > MAX_LINES && size > short * MIN_TITLE_SHARE) {
    size -= 2;
    lines = wrap(title, size, width);
  }
  return { size, lines };
}

// Drawn by Nyx rather than the image model, so every letter is spelled right and in the brand's font and colors.
export function coverSvg(text: CoverText, brand: Brand, format: Format): string {
  const margin = Math.round(Math.min(format.width, format.height) * MARGIN_SHARE);
  const width = format.width - margin * 2;
  const { size, lines } = fitTitle(text.title, format, width);
  const subSize = Math.round(size * SUBTITLE_RATIO);
  const blockHeight = lines.length * size * LINE_HEIGHT + (text.subtitle ? subSize * 2 : 0);
  const top = format.height - margin - blockHeight;
  const font = escapeXml(brand.font);
  const titleLines = lines
    .map((line, index) => `<tspan x="${margin}" y="${Math.round(top + size + index * size * LINE_HEIGHT)}">${escapeXml(line)}</tspan>`)
    .join('');
  const subtitleY = Math.round(top + lines.length * size * LINE_HEIGHT + subSize * SUBTITLE_GAP);
  const subtitle = text.subtitle
    ? `<text x="${margin}" y="${subtitleY}" font-family="${font}" font-size="${subSize}" fill="${brand.paper}" opacity="0.85">${escapeXml(text.subtitle)}</text>`
    : '';
  const name = brand.name
    ? `<text x="${margin}" y="${margin + subSize}" font-family="${font}" font-weight="700" font-size="${subSize}" fill="${brand.paper}">${escapeXml(brand.name)}</text>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${format.width}" height="${format.height}">
<defs><linearGradient id="scrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="${brand.ink}" stop-opacity="0"/><stop offset="1" stop-color="${brand.ink}" stop-opacity="${SCRIM_OPACITY}"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#scrim)"/>
<rect x="${margin}" y="${Math.round(top - subSize)}" width="${Math.round(size * RULE_WIDTH)}" height="${Math.max(RULE_MIN_HEIGHT, Math.round(size / RULE_HEIGHT_DIVISOR))}" fill="${brand.accent}"/>
<text font-family="${font}" font-weight="700" font-size="${size}" fill="${brand.paper}">${titleLines}</text>
${subtitle}${name}
</svg>`;
}
