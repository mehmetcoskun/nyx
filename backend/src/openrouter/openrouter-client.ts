import { NyxError } from '#src/cli/nyx-error';
import { readEnv } from '#src/config/env';
import { readField, readPath } from '#src/usage/usage-entry';

export type ChatPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }
  | { type: 'input_audio'; input_audio: { data: string; format: string } }
  | { type: 'video_url'; video_url: { url: string } }
  | { type: 'file'; file: { filename: string; file_data: string } };
export type ChatMessage = { role: 'system' | 'user'; content: string | ChatPart[] };

const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const KEY_NAME = 'OPENROUTER_API_KEY';
const REQUEST_TIMEOUT_MS = 120_000;
const ERROR_DETAIL_CHARS = 300;
const DATA_URL = /^data:image\/[a-z+]+;base64,(.+)$/;

export function hasOpenRouter(): boolean {
  return readEnv(KEY_NAME) !== null;
}

function readReply(data: unknown): string {
  if (typeof data !== 'object' || data === null || !('choices' in data) || !Array.isArray(data.choices)) return '';
  const [first]: unknown[] = data.choices;
  if (typeof first !== 'object' || first === null || !('message' in first)) return '';
  const { message } = first;
  return typeof message === 'object' && message !== null && 'content' in message && typeof message.content === 'string' ? message.content.trim() : '';
}

async function post(body: object): Promise<unknown> {
  const key = readEnv(KEY_NAME);
  if (!key) throw new NyxError('errors.noOpenRouter');
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'x-title': 'Nyx' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new NyxError('errors.openRouterFailed', { detail: `${response.status} ${JSON.stringify(data).slice(0, ERROR_DETAIL_CHARS)}` });
  return data;
}

// One place talks to OpenRouter, so the key, timeout and error wording stay the same for every module.
export async function chat(model: string, messages: ChatMessage[]): Promise<string> {
  return readReply(await post({ model, messages }));
}

function readImages(data: unknown): Buffer[] {
  const message = readPath(data, 'choices', 0, 'message');
  const images = readField(message, 'images');
  if (!Array.isArray(images)) return [];
  return images.flatMap((image) => {
    const url = readPath(image, 'image_url', 'url');
    const match = typeof url === 'string' ? DATA_URL.exec(url) : null;
    return match?.[1] ? [Buffer.from(match[1], 'base64')] : [];
  });
}

// Image models answer through the same endpoint; the pictures come back as base64 data URLs.
export async function generateImage(model: string, parts: ChatPart[], aspectRatio: string): Promise<Buffer> {
  const data = await post({ model, messages: [{ role: 'user', content: parts }], modalities: ['image', 'text'], image_config: { aspect_ratio: aspectRatio } });
  const [image] = readImages(data);
  if (!image) throw new NyxError('errors.noImage', { detail: readReply(data).slice(0, ERROR_DETAIL_CHARS) });
  return image;
}

export function modelFor(envName: string, fallback: string): string {
  return readEnv(envName) ?? fallback;
}
