import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { isJsonObject } from '#src/config/json-file';
import { getLanguage, LANGUAGE_NAMES } from '#src/locales/translate';
import { readJsonArray } from '#src/openrouter/json-reply';
import { chat, modelFor } from '#src/openrouter/openrouter-client';
import { readBrand } from '#src/studio/brand';
import { creationFolder } from '#src/studio/creations';
import { requireFormat } from '#src/studio/formats';

export type Scene = { caption: string; picture: string; seconds: number; image: string };
export type VideoPlan = { path: string; title: string; format: string; music: string; scenes: Scene[] };
type VaultPlanInput = Omit<VideoPlan, 'scenes'> & { scenes: unknown };

const DEFAULT_PLAN_MODEL = 'anthropic/claude-sonnet-5.5';
const PLAN_FILE = 'plan.json';
const MIN_SECONDS = 2;
const MAX_SECONDS = 10;
const DEFAULT_SECONDS = 4;
const MAX_SCENES = 12;

function readScene(value: unknown): Scene[] {
  if (!isJsonObject(value)) return [];
  const caption = typeof value['caption'] === 'string' ? value['caption'].trim() : '';
  const picture = typeof value['picture'] === 'string' ? value['picture'].trim() : '';
  const raw = Number(value['seconds'] ?? DEFAULT_SECONDS);
  const seconds = Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Number.isFinite(raw) ? raw : DEFAULT_SECONDS));
  const image = typeof value['image'] === 'string' ? value['image'] : '';
  return picture || image ? [{ caption, picture, seconds, image }] : [];
}

function readScenes(value: unknown): Scene[] {
  return Array.isArray(value) ? value.flatMap(readScene).slice(0, MAX_SCENES) : [];
}

export function savePlan(vault: string, plan: VaultPlanInput): VideoPlan {
  const saved: VideoPlan = { ...plan, scenes: readScenes(plan.scenes) };
  writeFileSync(join(vault, plan.path, PLAN_FILE), `${JSON.stringify(saved, null, 2)}\n`);
  return saved;
}

export function readPlan(vault: string, path: string): VideoPlan {
  const file = join(vault, path, PLAN_FILE);
  if (!path.startsWith('media/videos/') || path.includes('..') || !existsSync(file)) throw new NyxError('errors.noteMissing', { path });
  const data: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isJsonObject(data)) throw new NyxError('errors.noteMissing', { path });
  const text = (key: string) => (typeof data[key] === 'string' ? data[key] : '');
  return { path, title: text('title'), format: text('format'), music: text('music'), scenes: readScenes(data['scenes']) };
}

// A model writes the storyboard; the person can change any caption or picture before the video is made.
export async function planVideo(vault: string, topic: string, sceneCount: number, format: string): Promise<VideoPlan> {
  const brand = readBrand(vault);
  const count = Math.min(MAX_SCENES, Math.max(1, sceneCount));
  const shape = requireFormat(format);
  const prompt = [
    `Plan a short ${shape.ratio} video about: ${topic}`,
    brand.voice ? `Tone: ${brand.voice}.` : '',
    `Write exactly ${count} scenes. Captions are short on-screen lines in ${LANGUAGE_NAMES[getLanguage()]} (at most 10 words). Pictures are English image prompts with no text in them.`,
    'Answer with a JSON array only: [{"caption":"...","picture":"...","seconds":4}]',
  ].join('\n');
  const reply = await chat(modelFor('NYX_PLAN_MODEL', DEFAULT_PLAN_MODEL), [{ role: 'user', content: prompt }]);
  const scenes = readScenes(readJsonArray(reply));
  if (scenes.length === 0) throw new NyxError('errors.noPlan');
  return savePlan(vault, { path: creationFolder(vault, 'video', topic), title: topic, format: shape.id, music: '', scenes });
}
