import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';
import type { CaptureType } from '#src/capture/detect-capture';
import { NyxError } from '#src/cli/nyx-error';
import { getLanguage, LANGUAGE_NAMES } from '#src/locales/translate';
import { chat, hasOpenRouter, modelFor, type ChatPart } from '#src/openrouter/openrouter-client';
import { shrinkVideo, transcribeLocally } from './local-tools';

export type MediaSource = { type: CaptureType; file: string | null; url: string | null; question?: string };

// Reads images, audio, video and PDF in one request; NYX_MEDIA_MODEL in backend/.env picks another.
const DEFAULT_MEDIA_MODEL = 'google/gemini-3.8-flash';
export const BINARY_TYPE = 'application/octet-stream';
const VIDEO_UPLOAD_BYTES = 20_000_000;
const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.pdf': 'application/pdf',
};
const ASKS: Partial<Record<CaptureType, string>> = {
  image: "Describe what this image shows for a developer's notes. Copy any visible text, error message or code exactly.",
  audio: 'Transcribe the speech, then add a short summary with the points worth remembering.',
  video: 'Summarize what happens and what is said, in order, with the points worth remembering. Copy any on-screen code or text exactly.',
  pdf: "Summarize this document for a developer's notes: 3 to 8 bullet points with the facts worth remembering.",
};

function dataUrl(file: string): string {
  const mime = MIME[extname(file).toLowerCase()] ?? BINARY_TYPE;
  return `data:${mime};base64,${readFileSync(file).toString('base64')}`;
}

async function mediaPart(source: MediaSource, dir: string): Promise<ChatPart> {
  const { type, file, url } = source;
  if (!file) return { type: 'video_url', video_url: { url: url ?? '' } };
  if (type === 'image') return { type: 'image_url', image_url: { url: dataUrl(file) } };
  if (type === 'audio')
    return { type: 'input_audio', input_audio: { data: readFileSync(file).toString('base64'), format: extname(file).slice(1).toLowerCase() } };
  if (type === 'pdf') return { type: 'file', file: { filename: basename(file), file_data: dataUrl(file) } };
  const isLarge = statSync(file).size > VIDEO_UPLOAD_BYTES;
  const upload = isLarge ? ((await shrinkVideo(file, dir)) ?? file) : file;
  return { type: 'video_url', video_url: { url: dataUrl(upload) } };
}

async function withModel(source: MediaSource): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'nyx-media-'));
  try {
    const ask = source.question ?? ASKS[source.type] ?? ASKS.pdf ?? '';
    const text = `${ask} Answer in ${LANGUAGE_NAMES[getLanguage()]}.`;
    return await chat(modelFor('NYX_MEDIA_MODEL', DEFAULT_MEDIA_MODEL), [{ role: 'user', content: [{ type: 'text', text }, await mediaPart(source, dir)] }]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// OpenRouter sees and hears everything; without a key only speech can be handled, by whisper.cpp on this computer.
export async function describeMedia(source: MediaSource): Promise<string> {
  if (hasOpenRouter()) return withModel(source);
  const canHear = source.file && (source.type === 'audio' || source.type === 'video');
  const text = canHear ? await transcribeLocally(source.file ?? '', getLanguage()) : null;
  if (text === null) throw new NyxError('errors.noMediaReader');
  return text;
}
