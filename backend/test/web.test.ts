import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listTasks } from '#src/tasks/tasks';
import { handleRequest, type WebApp } from '#src/web/handle-request';
import { createSandbox, type Sandbox } from './sandbox';

const PORT = 4321;
const BASE = `http://127.0.0.1:${PORT}`;
const KEY = 'secret';
const COOKIE = `nyx_key=${KEY}`;

function call(app: WebApp, path: string, headers: Record<string, string> = {}, init: RequestInit = {}): Promise<Response> {
  return handleRequest(app, new Request(`${BASE}${path}`, { ...init, headers: { host: `127.0.0.1:${PORT}`, ...headers } }));
}

describe('web server', () => {
  let sandbox: Sandbox;
  let app: WebApp;
  beforeEach(() => {
    sandbox = createSandbox();
    const distDir = mkdtempSync(join(tmpdir(), 'nyx-dist-'));
    mkdirSync(join(distDir, 'assets'));
    writeFileSync(join(distDir, 'index.html'), '<div id="root"></div>');
    app = { vault: sandbox.vault, key: KEY, port: PORT, distDir };
  });
  afterEach(() => sandbox.cleanup());

  it('trades the key in the link for a cookie', async () => {
    const response = await call(app, `/?key=${KEY}`);
    expect(response.status).toBe(303);
    expect(response.headers.get('set-cookie')).toContain(COOKIE);
  });

  it('refuses data without the cookie and from a foreign host', async () => {
    expect((await call(app, '/api/overview')).status).toBe(403);
    expect((await call(app, '/api/overview', { host: 'evil.test', cookie: COOKIE })).status).toBe(403);
  });

  it('serves the overview, notes and the app shell', async () => {
    const overview = await call(app, '/api/overview', { cookie: COOKIE });
    expect(overview.status).toBe(200);
    expect(await overview.json()).toHaveProperty('queue');
    const notes: unknown = await (await call(app, '/api/notes', { cookie: COOKIE })).json();
    expect(Array.isArray(notes) && notes.length > 0).toBe(true);
    expect(await (await call(app, '/tasks')).text()).toContain('root');
    expect(await (await call(app, '/../../etc/passwd')).text()).toContain('root');
  });

  it('turns a bad request into a readable error', async () => {
    const response = await call(app, '/api/note?path=../secret.md', { cookie: COOKIE });
    expect(response.status).toBe(400);
    expect(await response.json()).toHaveProperty('error');
  });

  it('adds and finishes a task', async () => {
    const headers = { cookie: COOKIE, 'content-type': 'application/json' };
    await call(app, '/api/tasks', headers, { method: 'POST', body: JSON.stringify({ title: 'Ship it', project: '' }) });
    await call(app, '/api/tasks/status', headers, { method: 'POST', body: JSON.stringify({ id: 'ship-it', isOpen: false }) });
    expect(listTasks(sandbox.vault).find((task) => task.id === 'ship-it')?.isOpen).toBe(false);
  });

  it('moves a deleted note to the trash and keeps the profile', async () => {
    const headers = { cookie: COOKIE, 'content-type': 'application/json' };
    const remove = (path: string) => call(app, '/api/note/delete', headers, { method: 'POST', body: JSON.stringify({ path }) });
    writeFileSync(join(sandbox.vault, 'notes', 'old.md'), '# Old\n\ngone\n');
    expect((await remove('notes/old.md')).status).toBe(200);
    expect(existsSync(join(sandbox.vault, 'notes', 'old.md'))).toBe(false);
    expect(existsSync(join(sandbox.vault, '.trash'))).toBe(true);
    expect((await remove('me.md')).status).toBe(400);
  });
});
