import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import { brandStyle, readBrand, type Brand } from './brand';
import { creationFolder, recordCreation, type Creation } from './creations';
import { requireFormat, type Format } from './formats';
import { MAX_COUNT, renderPicture } from './make-images';
import { coverSvg, type CoverText } from './text-layer';

export type CoverRequest = CoverText & { format: string; count: number; idea: string };

const LOGO_SHARE = 0.12;
const LOGO_MARGIN_SHARE = 0.05;
// Each cover asks for a different composition, so the options really differ.
const STYLES = ['a bold close-up', 'a wide calm scene', 'a minimal abstract composition', 'a strong graphic shape'];

async function logoLayer(vault: string, brand: Brand, format: Format): Promise<OverlayOptions[]> {
  if (!brand.logo || !existsSync(join(vault, brand.logo))) return [];
  const width = Math.round(format.width * LOGO_SHARE);
  const input = await sharp(join(vault, brand.logo)).resize({ width }).png().toBuffer();
  const margin = Math.round(Math.min(format.width, format.height) * LOGO_MARGIN_SHARE);
  return [{ input, top: margin, left: format.width - width - margin }];
}

export async function makeCovers(vault: string, request: CoverRequest): Promise<Creation> {
  const format = requireFormat(request.format);
  const brand = readBrand(vault);
  const subject = request.idea || request.title;
  const count = Math.min(Math.max(1, request.count), MAX_COUNT);
  const backgrounds = await Promise.all(
    Array.from({ length: count }, (_, index) => {
      const text = `Background artwork for a cover about: ${subject}. ${STYLES[index % STYLES.length]}. Keep the lower third calm and dark enough for a white title. ${brandStyle(brand)} No text, no letters, no logos.`;
      return renderPicture([{ type: 'text', text }], format);
    }),
  );
  const overlay = Buffer.from(coverSvg(request, brand, format));
  const logo = await logoLayer(vault, brand, format);
  const folder = creationFolder(vault, 'cover', request.title);
  const files = await Promise.all(
    backgrounds.map(async (background, index) => {
      const file = `${folder}/${index + 1}.png`;
      await sharp(background)
        .composite([{ input: overlay }, ...logo])
        .png()
        .toFile(join(vault, file));
      return file;
    }),
  );
  return recordCreation(vault, { kind: 'cover', title: request.title, prompt: subject, files });
}
