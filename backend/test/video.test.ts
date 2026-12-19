import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasCommand } from '#src/system/run-process';
import { renderVideo } from '#src/video/render-video';
import { planVideo, readPlan, savePlan } from '#src/video/video-plan';
import { createSandbox, type Sandbox } from './sandbox';

const PLAN_REPLY =
  'Here:\n[{"caption":"Remember everything","picture":"a glowing notebook","seconds":3},{"caption":"","picture":"","seconds":4},{"caption":"Done","picture":"a calm desk","seconds":99}]';

describe('video engine', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
    process.env['OPENROUTER_API_KEY'] = 'test-key';
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ choices: [{ message: { content: PLAN_REPLY } }] }), { status: 200 }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['OPENROUTER_API_KEY'];
    sandbox.cleanup();
  });

  it('keeps only usable scenes and clamps their length', async () => {
    const plan = await planVideo(sandbox.vault, 'memory for agents', 3, 'story');
    expect(plan.scenes.map((scene) => scene.seconds)).toEqual([3, 10]);
    expect(readPlan(sandbox.vault, plan.path).scenes).toHaveLength(2);
    expect(() => readPlan(sandbox.vault, '../outside')).toThrow();
  });

  it.skipIf(!hasCommand('ffmpeg'))('renders a video from pictures already in the plan and cleans up the steps', async () => {
    const plan = await planVideo(sandbox.vault, 'memory', 2, 'square');
    const scenes = await Promise.all(
      plan.scenes.map(async (scene, index) => {
        const image = `${plan.path}/own-${index}.png`;
        await sharp({ create: { width: 200, height: 200, channels: 3, background: '#2b4bff' } })
          .png()
          .toFile(join(sandbox.vault, image));
        return { ...scene, seconds: 2, image };
      }),
    );
    savePlan(sandbox.vault, { ...plan, scenes });
    const creation = await renderVideo(sandbox.vault, plan.path);
    expect(existsSync(join(sandbox.vault, creation.files[0] ?? ''))).toBe(true);
    expect(readdirSync(join(sandbox.vault, plan.path)).filter((name) => name.startsWith('clip-') || name.startsWith('caption-'))).toEqual([]);
  });
});
