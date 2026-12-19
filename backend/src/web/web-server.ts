import { handleRequest, type WebApp } from './handle-request';
import { createKey, KEY_PARAM } from './web-access';

export type ServerOptions = { vault: string; port: number; distDir: string; idleMs: number };
export type RunningServer = { url: string; closed: Promise<void> };

const LOCAL_ADDRESS = '127.0.0.1';
// How often the idle timer looks; small next to the idle limit, so shutdown is never late by much.
const IDLE_CHECK_MS = 15_000;

// The open page asks for fresh data every few seconds, so silence means every tab is closed.
export function startServer(options: ServerOptions): RunningServer {
  const key = createKey();
  let lastRequest = Date.now();
  let app: WebApp | null = null;
  const server = Bun.serve({
    hostname: LOCAL_ADDRESS,
    port: options.port,
    fetch: (request) => {
      lastRequest = Date.now();
      return app ? handleRequest(app, request) : new Response(null);
    },
  });
  const port = server.port ?? options.port;
  app = { vault: options.vault, key, port, distDir: options.distDir };
  const closed = new Promise<void>((resolve) => {
    const timer = setInterval(() => {
      if (Date.now() - lastRequest < options.idleMs) return;
      clearInterval(timer);
      void server.stop().then(resolve);
    }, IDLE_CHECK_MS);
  });
  return { url: `http://${LOCAL_ADDRESS}:${port}/?${KEY_PARAM}=${key}`, closed };
}
