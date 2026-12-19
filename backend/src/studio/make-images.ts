import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import sharp from 'sharp';
import { generateImage, modelFor, type ChatPart } from '#src/openrouter/openrouter-client';
import { brandStyle, readBrand } from './brand';
import { creationFolder, recordCreation, type Creation } from './creations';
import { requireFormat, type Format } from './formats';

export type ImageRequest = { prompt: string; format: string; count: number; reference?: string };

// Draws well and follows edits from a reference picture; NYX_IMAGE_MODEL in backend/.env picks another.
const DEFAULT_IMAGE_MODEL = 'google/gemini-3.1-flash-image';
export const MAX_COUNT = 4;

function imageModel(): string {
  return modelFor('NYX_IMAGE_MODEL', DEFAULT_IMAGE_MODEL);
}

function referencePart(vault: string, path: string): ChatPart {
  const bytes = readFileSync(join(vault, path));
  const type = extname(path).slice(1).toLowerCase().replace('jpg', 'jpeg');
  return { type: 'image_url', image_url: { url: `data:image/${type};base64,${bytes.toString('base64')}` } };
}

// The model is asked for the ratio, then every picture is cropped to the exact pixel size of the format.
export async function renderPicture(parts: ChatPart[], format: Format): Promise<Buffer> {
  const image = await generateImage(imageModel(), parts, format.ratio);
  return sharp(image).resize(format.width, format.height, { fit: 'cover' }).png().toBuffer();
}

export async function makeImages(vault: string, request: ImageRequest): Promise<Creation> {
  const format = requireFormat(request.format);
  const brand = readBrand(vault);
  const text = `${request.prompt}\n\n${brandStyle(brand)} Do not add any text or letters unless the request asks for them.`;
  const parts: ChatPart[] = [{ type: 'text', text }, ...(request.reference ? [referencePart(vault, request.reference)] : [])];
  const count = Math.min(Math.max(1, request.count), MAX_COUNT);
  const pictures = await Promise.all(Array.from({ length: count }, () => renderPicture(parts, format)));
  const folder = creationFolder(vault, 'image', request.prompt);
  const files = await Promise.all(
    pictures.map(async (picture, index) => {
      const file = `${folder}/${index + 1}.png`;
      await sharp(picture).toFile(join(vault, file));
      return file;
    }),
  );
  return recordCreation(vault, { kind: 'image', title: request.prompt, prompt: request.prompt, files });
}
