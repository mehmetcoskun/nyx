import { randomBytes } from 'node:crypto';

export const KEY_PARAM = 'key';
const COOKIE_NAME = 'nyx_key';
const KEY_BYTES = 24;
const LOCAL_HOSTS = ['127.0.0.1', 'localhost'];

export function createKey(): string {
  return randomBytes(KEY_BYTES).toString('hex');
}

// A page on another site could point the browser at this port; a foreign Host header means DNS rebinding.
export function isLocalHost(request: Request, port: number): boolean {
  const host = request.headers.get('host') ?? '';
  return LOCAL_HOSTS.some((name) => host === `${name}:${port}`);
}

export function hasKey(request: Request, key: string): boolean {
  const cookies = (request.headers.get('cookie') ?? '').split(';').map((part) => part.trim());
  return cookies.includes(`${COOKIE_NAME}=${key}`);
}

// The key arrives once in the URL Nyx opens, then lives in a cookie other sites cannot send.
export function keyCookie(key: string): string {
  return `${COOKIE_NAME}=${key}; HttpOnly; SameSite=Strict; Path=/`;
}
