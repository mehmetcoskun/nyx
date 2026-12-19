import { existsSync, statSync } from 'node:fs';
import { extname } from 'node:path';
import { expandHome } from '#src/text/expand-home';

const CAPTURE_TYPES = ['link', 'text', 'video', 'audio', 'image', 'pdf', 'file'] as const;
export type CaptureType = (typeof CAPTURE_TYPES)[number];

export function isCaptureType(value: unknown): value is CaptureType {
  return CAPTURE_TYPES.some((type) => type === value);
}
export type DetectedCapture = { type: CaptureType; url: string | null; path: string | null; text: string };

const URL_PATTERN = /^https?:\/\/\S+$/i;
const VIDEO_HOSTS = ['youtube.com', 'youtu.be', 'vimeo.com', 'tiktok.com'];
const EXTENSIONS: Record<string, CaptureType> = {
  '.png': 'image',
  '.jpg': 'image',
  '.jpeg': 'image',
  '.gif': 'image',
  '.webp': 'image',
  '.mp3': 'audio',
  '.wav': 'audio',
  '.m4a': 'audio',
  '.ogg': 'audio',
  '.mp4': 'video',
  '.mov': 'video',
  '.webm': 'video',
  '.mkv': 'video',
  '.pdf': 'pdf',
  '.md': 'text',
  '.txt': 'text',
};

export function typeOfName(name: string): CaptureType {
  return EXTENSIONS[extname(name).toLowerCase()] ?? 'file';
}

// Media waits for the see-and-hear module; links and text can become notes right away.
export function isMedia(type: CaptureType): boolean {
  return type !== 'link' && type !== 'text';
}

function urlType(url: string): CaptureType {
  const { hostname, pathname } = new URL(url);
  if (VIDEO_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`))) return 'video';
  const byName = typeOfName(pathname);
  return byName === 'file' || byName === 'text' ? 'link' : byName;
}

export function detectCapture(input: string): DetectedCapture {
  const text = input.trim();
  if (URL_PATTERN.test(text)) return { type: urlType(text), url: text, path: null, text: '' };
  const path = expandHome(text);
  const isFile = !text.includes('\n') && existsSync(path) && statSync(path).isFile();
  if (isFile) return { type: typeOfName(path), url: null, path, text: '' };
  return { type: 'text', url: null, path: null, text };
}
