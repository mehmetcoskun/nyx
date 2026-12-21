import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { BINARY_TYPE } from '#src/media/describe-media';
import { hasOpenRouter } from '#src/openrouter/openrouter-client';
import { makeScene } from '#src/scene/make-scene';
import { readBrand, writeBrand } from '#src/studio/brand';
import { deleteCreation, listCreations, requireMediaFile } from '#src/studio/creations';
import { FORMATS } from '#src/studio/formats';
import { makeCovers } from '#src/studio/make-covers';
import { makeImages } from '#src/studio/make-images';
import { renderVideo } from '#src/video/render-video';
import { planVideo, readPlan, savePlan } from '#src/video/video-plan';
import { readBody, requireText } from './request-body';

type Context = { vault: string; request: Request; url: URL };

const MEDIA_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.html': 'text/html; charset=utf-8',
};
// A generated scene runs its own scripts; the sandbox keeps it away from the cookie and the API.
const SCENE_POLICY = "sandbox allow-scripts; default-src * data: blob: 'unsafe-inline' 'unsafe-eval'";

function text(body: Record<string, unknown>, key: string): string {
  const value = body[key];
  return typeof value === 'string' ? value : '';
}

export function studioState({ vault }: Context): unknown {
  return { brand: readBrand(vault), creations: listCreations(vault), formats: FORMATS.map((format) => format.id), canGenerate: hasOpenRouter() };
}

export async function brandSave({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  const keys = ['name', 'ink', 'accent', 'paper', 'font', 'voice', 'logo'] as const;
  return writeBrand(vault, Object.fromEntries(keys.filter((key) => typeof body[key] === 'string').map((key) => [key, text(body, key)])));
}

export async function studioImage({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  return makeImages(vault, { prompt: requireText(body, 'prompt'), format: text(body, 'format'), count: Number(body['count'] ?? 1) });
}

export async function studioCover({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  return makeCovers(vault, {
    title: requireText(body, 'title'),
    subtitle: text(body, 'subtitle'),
    idea: text(body, 'idea'),
    format: text(body, 'format'),
    count: Number(body['count'] ?? 1),
  });
}

export function mediaFile({ vault, url }: Context): Response {
  const path = requireMediaFile(vault, url.searchParams.get('path') ?? '');
  const type = MEDIA_TYPES[extname(path).toLowerCase()] ?? BINARY_TYPE;
  const headers: Record<string, string> = { 'content-type': type, 'cache-control': 'no-store' };
  if (type.startsWith('text/html')) headers['content-security-policy'] = SCENE_POLICY;
  return new Response(readFileSync(path), { headers });
}

export async function videoPlan({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  return planVideo(vault, requireText(body, 'topic'), Number(body['scenes'] ?? 1), text(body, 'format'));
}

export async function videoPlanSave({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  const plan = readPlan(vault, requireText(body, 'path'));
  return savePlan(vault, { ...plan, music: text(body, 'music'), scenes: body['scenes'] });
}

export async function videoRender({ vault, request }: Context): Promise<unknown> {
  return renderVideo(vault, requireText(await readBody(request), 'path'));
}

export function videoPlanGet({ vault, url }: Context): unknown {
  return readPlan(vault, url.searchParams.get('path') ?? '');
}

export async function studioScene({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  const from = text(body, 'from');
  return makeScene(vault, { description: requireText(body, 'description'), from: from || undefined });
}

export async function studioDelete({ vault, request }: Context): Promise<unknown> {
  deleteCreation(vault, requireText(await readBody(request), 'id'));
  return { isDone: true };
}
