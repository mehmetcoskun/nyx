import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { chat, modelFor } from '#src/openrouter/openrouter-client';
import { readBrand } from '#src/studio/brand';
import { creationFolder, recordCreation, type Creation } from '#src/studio/creations';

export type SceneRequest = { description: string; from?: string };

// A strong code model; NYX_SCENE_MODEL in backend/.env picks another.
const DEFAULT_SCENE_MODEL = 'anthropic/claude-sonnet-5.5';
// Pinned to one release, so a scene that works today keeps working after three.js changes.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0';
const HTML_FENCE = /```html\s*([\s\S]*?)```/i;
const DOCTYPE = /<!doctype html[\s\S]*<\/html>/i;
const SCENE_FILE = /^media\/scenes\/[^/]+\/scene(?:-\d+)?\.html$/;

function instructions(): string {
  return `Write one self-contained HTML file with a three.js scene. Rules:
- Load three.js only through this import map: {"imports":{"three":"${THREE_URL}/build/three.module.js","three/addons/":"${THREE_URL}/examples/jsm/"}}
- No other files, fonts, textures or network requests; build every shape and material in code.
- Full-window canvas, handle resize and devicePixelRatio, OrbitControls, a requestAnimationFrame loop, soft lighting and shadows where they help.
- Answer with the HTML only, inside one \`\`\`html code block.`;
}

function readHtml(reply: string): string {
  const html = HTML_FENCE.exec(reply)?.[1] ?? DOCTYPE.exec(reply)?.[0] ?? '';
  if (!html.includes('<script') || !html.includes('three')) throw new NyxError('errors.noScene');
  return html.trim();
}

function requireSceneFile(vault: string, path: string): string {
  if (!SCENE_FILE.test(path) || !existsSync(join(vault, path))) throw new NyxError('errors.noteMissing', { path });
  return readFileSync(join(vault, path), 'utf8');
}

// A change keeps the earlier file and writes the next version beside it, so a worse result never replaces a good one.
function nextFile(vault: string, from: string | undefined, description: string): string {
  if (!from) return `${creationFolder(vault, 'scene', description)}/scene.html`;
  const folder = dirname(from);
  let version = 2;
  while (existsSync(join(vault, folder, `scene-${version}.html`))) version += 1;
  return `${folder}/scene-${version}.html`;
}

export async function makeScene(vault: string, request: SceneRequest): Promise<Creation> {
  const brand = readBrand(vault);
  const colors = `Use these colors: ${brand.ink}, ${brand.accent} and ${brand.paper}.`;
  const base = request.from ? requireSceneFile(vault, request.from) : null;
  const ask = base ? `Change this scene: ${request.description}\n\nCurrent file:\n\`\`\`html\n${base}\n\`\`\`` : `Scene: ${request.description}\n${colors}`;
  const reply = await chat(modelFor('NYX_SCENE_MODEL', DEFAULT_SCENE_MODEL), [
    { role: 'system', content: instructions() },
    { role: 'user', content: ask },
  ]);
  const file = nextFile(vault, request.from, request.description);
  writeFileSync(join(vault, file), `${readHtml(reply)}\n`);
  return recordCreation(vault, { kind: 'scene', title: request.description, prompt: request.from ?? '', files: [file] });
}
