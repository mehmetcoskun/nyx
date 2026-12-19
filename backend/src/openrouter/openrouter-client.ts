import { NyxError } from '#src/cli/nyx-error';
import { readEnv } from '#src/config/env';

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

// One place talks to OpenRouter, so the key, timeout and error wording stay the same for every module.
export async function chat(model: string, messages: ChatMessage[]): Promise<string> {
  const key = readEnv(KEY_NAME);
  if (!key) throw new NyxError('errors.noOpenRouter');
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'x-title': 'Nyx' },
    body: JSON.stringify({ model, messages }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new NyxError('errors.openRouterFailed', { detail: `${response.status} ${JSON.stringify(data).slice(0, ERROR_DETAIL_CHARS)}` });
  return readReply(data);
}

export function modelFor(envName: string, fallback: string): string {
  return readEnv(envName) ?? fallback;
}
