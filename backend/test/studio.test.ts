import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readBrand, writeBrand } from '#src/studio/brand';
import { deleteCreation, listCreations, requireMediaFile } from '#src/studio/creations';
import { makeCovers } from '#src/studio/make-covers';
import { makeImages } from '#src/studio/make-images';
import { createSandbox, type Sandbox } from './sandbox';

describe('studio', () => {
  let sandbox: Sandbox;
  let prompts: string[] = [];
  beforeEach(async () => {
    sandbox = createSandbox();
    prompts = [];
    process.env['OPENROUTER_API_KEY'] = 'test-key';
    const png = (
      await sharp({ create: { width: 64, height: 64, channels: 3, background: '#336699' } })
        .png()
        .toBuffer()
    ).toString('base64');
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      const body = JSON.parse(init.body);
      prompts.push(JSON.stringify(body.messages));
      expect(body.modalities).toEqual(['image', 'text']);
      return new Response(JSON.stringify({ choices: [{ message: { content: '', images: [{ image_url: { url: `data:image/png;base64,${png}` } }] } }] }), {
        status: 200,
      });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['OPENROUTER_API_KEY'];
    sandbox.cleanup();
  });

  it('keeps the brand in the vault and refuses bad colors', () => {
    writeBrand(sandbox.vault, { name: 'Shop', accent: '#00B894' });
    expect(readBrand(sandbox.vault)).toMatchObject({ name: 'Shop', accent: '#00B894', ink: '#111111' });
    expect(() => writeBrand(sandbox.vault, { ink: 'red' })).toThrow();
  });

  it('makes pictures at the exact size of the format with the brand style', async () => {
    writeBrand(sandbox.vault, { accent: '#00B894' });
    const creation = await makeImages(sandbox.vault, { prompt: 'a calm desk', format: 'story', count: 2 });
    expect(creation.files).toHaveLength(2);
    const meta = await sharp(join(sandbox.vault, creation.files[0] ?? '')).metadata();
    expect([meta.width, meta.height]).toEqual([1080, 1920]);
    expect(prompts[0]).toContain('#00B894');
    expect(listCreations(sandbox.vault)[0]?.kind).toBe('image');
  });

  it('asks for different compositions for each cover', async () => {
    const creation = await makeCovers(sandbox.vault, { title: 'Hafıza', subtitle: '', idea: '', format: 'youtube', count: 3 });
    expect(creation.files).toHaveLength(3);
    expect(new Set(prompts).size).toBe(3);
    expect(prompts.join()).toContain('No text');
  });

  it('serves only files under media', () => {
    expect(() => requireMediaFile(sandbox.vault, '../config/nyx.json')).toThrow();
    expect(() => requireMediaFile(sandbox.vault, 'media/../me.md')).toThrow();
  });

  it('moves a deleted creation to the trash with its folder', async () => {
    const creation = await makeImages(sandbox.vault, { prompt: 'a desk', format: 'square', count: 2 });
    deleteCreation(sandbox.vault, creation.id);
    expect(existsSync(join(sandbox.vault, dirname(creation.files[0] ?? '')))).toBe(false);
    expect(readdirSync(join(sandbox.vault, '.trash'))).toHaveLength(1);
    expect(listCreations(sandbox.vault)).toHaveLength(0);
    expect(() => deleteCreation(sandbox.vault, creation.id)).toThrow();
  });
});
