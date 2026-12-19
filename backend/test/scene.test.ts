import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeScene } from '#src/scene/make-scene';
import { createSandbox, type Sandbox } from './sandbox';

const PAGE =
  '<!DOCTYPE html><html><body><script type="importmap">{"imports":{"three":"x"}}</script><script type="module">import * as THREE from "three";</script></body></html>';

describe('three.js scenes', () => {
  let sandbox: Sandbox;
  let reply = '';
  const sent: string[] = [];
  beforeEach(() => {
    sandbox = createSandbox();
    process.env['OPENROUTER_API_KEY'] = 'test-key';
    sent.length = 0;
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      sent.push(init.body);
      return new Response(JSON.stringify({ choices: [{ message: { content: reply } }] }), { status: 200 });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['OPENROUTER_API_KEY'];
    sandbox.cleanup();
  });

  it('saves the page from a fenced reply and keeps versions when changing it', async () => {
    reply = `Sure:\n\`\`\`html\n${PAGE}\n\`\`\``;
    const first = await makeScene(sandbox.vault, { description: 'a turning planet' });
    const file = first.files[0] ?? '';
    expect(file).toMatch(/^media\/scenes\/.+\/scene\.html$/);
    expect(readFileSync(join(sandbox.vault, file), 'utf8')).toContain('importmap');
    const second = await makeScene(sandbox.vault, { description: 'make it red', from: file });
    expect(second.files[0]).toBe(file.replace('scene.html', 'scene-2.html'));
    expect(sent.at(-1)).toContain('make it red');
  });

  it('refuses replies without a three.js page and files outside scenes', async () => {
    reply = 'I cannot do that.';
    await expect(makeScene(sandbox.vault, { description: 'x' })).rejects.toThrow();
    await expect(makeScene(sandbox.vault, { description: 'x', from: '../notes/me.md' })).rejects.toThrow();
  });
});
