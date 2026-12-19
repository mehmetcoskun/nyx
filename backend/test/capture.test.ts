import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createCapture, listCaptures, processCapture } from '#src/capture/captures';
import { approveItem, dismissItem, listQueue } from '#src/inbox/approval-queue';
import { createSandbox, type Sandbox } from './sandbox';

const ARTICLE = `<html><head><title>Ignored</title></head><body><nav>Menu Home About</nav>
  <article><h1>Full text search in SQLite</h1><p>FTS5 adds full text search tables to SQLite and ranks rows with bm25.</p>
  <p>Prefix queries match the start of a word, which helps with suffixes.</p><p>The unicode61 tokenizer folds case.</p></article></body></html>`;

describe('capture', () => {
  let sandbox: Sandbox;
  let server: Server;
  let base = '';
  beforeAll(async () => {
    server = createServer((request, response) => {
      if (request.url === '/missing') return void response.writeHead(404).end();
      response.writeHead(200, { 'content-type': 'text/html' }).end(ARTICLE);
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  });
  afterAll(() => server.close());
  beforeEach(() => {
    sandbox = createSandbox();
  });
  afterEach(() => sandbox.cleanup());

  it('keeps plain text ready for approval', () => {
    const capture = createCapture(sandbox.vault, { input: 'Send campaigns in the customer time zone', project: 'Shop' });
    expect(capture.status).toBe('ready');
    expect(listQueue(sandbox.vault).map((item) => item.kind)).toEqual(['capture']);
  });

  it('reads a page into a draft and saves it with its link', async () => {
    const created = createCapture(sandbox.vault, { input: `${base}/fts`, project: null });
    expect(created.status).toBe('working');
    expect(listQueue(sandbox.vault)).toHaveLength(0);
    const capture = await processCapture(sandbox.vault, created.id);
    expect(capture.status).toBe('ready');
    expect(capture.title).toBe('Full text search in SQLite');
    expect(capture.body).toContain('bm25');
    expect(capture.body).not.toContain('Menu');
    const path = approveItem(sandbox.vault, capture.id, { title: capture.title, body: capture.body, tags: ['sqlite'], project: 'Nyx' });
    const saved = readFileSync(join(sandbox.vault, path), 'utf8');
    expect(path.startsWith('sources/')).toBe(true);
    expect(saved).toContain(`<${base}/fts>`);
    expect(saved).toContain('project: Nyx');
  });

  it('marks a page that cannot be opened', async () => {
    const created = createCapture(sandbox.vault, { input: `${base}/missing`, project: null });
    const capture = await processCapture(sandbox.vault, created.id);
    expect(capture.status).toBe('failed');
    expect(capture.error).toContain('404');
  });

  it('copies media into the inbox, keeps it waiting and moves it aside on dismiss', () => {
    const image = join(sandbox.vault, '..', 'screen.png');
    writeFileSync(image, 'png');
    const capture = createCapture(sandbox.vault, { input: image, project: null });
    expect(capture.status).toBe('waiting');
    expect(capture.type).toBe('image');
    expect(existsSync(join(sandbox.vault, capture.file ?? ''))).toBe(true);
    expect(listCaptures(sandbox.vault)).toHaveLength(1);
    const text = createCapture(sandbox.vault, { input: 'note to drop', project: null });
    dismissItem(sandbox.vault, text.id);
    expect(listCaptures(sandbox.vault)).toHaveLength(1);
  });
});
