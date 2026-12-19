import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';

const INDEX_FILE = 'index.html';
const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
};
const FALLBACK_TYPE = 'application/octet-stream';

function fileResponse(path: string): Response {
  return new Response(readFileSync(path), { headers: { 'content-type': CONTENT_TYPES[extname(path)] ?? FALLBACK_TYPE } });
}

// Unknown paths get the app itself, which routes in the browser.
export function serveStatic(distDir: string, pathname: string): Response {
  const root = resolve(distDir);
  const target = resolve(join(root, decodeURIComponent(pathname)));
  const isInside = target.startsWith(`${root}${sep}`);
  if (isInside && existsSync(target) && statSync(target).isFile()) return fileResponse(target);
  return fileResponse(join(root, INDEX_FILE));
}

export function hasBuild(distDir: string): boolean {
  return existsSync(join(distDir, INDEX_FILE));
}
