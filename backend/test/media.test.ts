import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCapture, processCapture } from '#src/capture/captures';
import { describeMedia } from '#src/media/describe-media';
import { createSandbox, type Sandbox } from './sandbox';

type SentPart = { type: string; image_url?: { url: string }; input_audio?: { format: string }; file?: { filename: string } };

describe('see and hear', () => {
  let sandbox: Sandbox;
  let parts: SentPart[] = [];
  beforeEach(() => {
    sandbox = createSandbox();
    parts = [];
    process.env['OPENROUTER_API_KEY'] = 'test-key';
    delete process.env['NYX_WHISPER_MODEL'];
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      parts = JSON.parse(init.body).messages[0].content;
      return new Response(JSON.stringify({ choices: [{ message: { content: 'A login form with the error "token expired".' } }] }), { status: 200 });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['OPENROUTER_API_KEY'];
    sandbox.cleanup();
  });

  const file = (name: string) => {
    const path = join(sandbox.vault, '..', name);
    writeFileSync(path, 'bytes');
    return path;
  };

  it('sends each kind of file in the shape OpenRouter expects', async () => {
    await describeMedia({ type: 'image', file: file('a.png'), url: null });
    expect(parts[1]?.image_url?.url.startsWith('data:image/png;base64,')).toBe(true);
    await describeMedia({ type: 'audio', file: file('b.mp3'), url: null });
    expect(parts[1]?.input_audio?.format).toBe('mp3');
    await describeMedia({ type: 'pdf', file: file('c.pdf'), url: null, question: 'What is the total?' });
    expect(parts[1]?.file?.filename).toBe('c.pdf');
    expect(JSON.stringify(parts[0])).toContain('What is the total?');
  });

  it('turns a captured image into a draft ready for approval', async () => {
    const created = createCapture(sandbox.vault, { input: file('screen.png'), project: null });
    const capture = await processCapture(sandbox.vault, created.id);
    expect(capture.status).toBe('ready');
    expect(capture.body).toContain('token expired');
  });

  it('keeps media waiting when nothing can read it', async () => {
    delete process.env['OPENROUTER_API_KEY'];
    const created = createCapture(sandbox.vault, { input: file('shot.png'), project: null });
    const capture = await processCapture(sandbox.vault, created.id);
    expect(capture.status).toBe('waiting');
    expect(capture.error).toContain('OPENROUTER_API_KEY');
  });
});
