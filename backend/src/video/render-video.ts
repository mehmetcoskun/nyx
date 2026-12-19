import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { NyxError } from '#src/cli/nyx-error';
import { AUDIO_CODEC, FFMPEG, VIDEO_CODEC } from '#src/media/local-tools';
import { brandStyle, readBrand } from '#src/studio/brand';
import { recordCreation, type Creation } from '#src/studio/creations';
import { requireFormat, type Format } from '#src/studio/formats';
import { renderPicture } from '#src/studio/make-images';
import { hasCommand, runProcessAsync } from '#src/system/run-process';
import { captionSvg } from './caption-layer';
import { readPlan, savePlan, type Scene, type VideoPlan } from './video-plan';

const FPS = 30;
const ZOOM_STEP = 0.0007;
const MAX_ZOOM = 1.1;
const MUSIC_FADE_SECONDS = 2;
const VIDEO_FILE = 'video.mp4';
const LOOP = '-loop';
const ERROR_TAIL_CHARS = 300;

async function run(args: string[]): Promise<void> {
  const result = await runProcessAsync(FFMPEG, ['-loglevel', 'error', '-y', ...args]);
  if (!result.isOk) throw new NyxError('errors.ffmpegFailed', { detail: result.output.slice(-ERROR_TAIL_CHARS) });
}

// Missing pictures are made in parallel; pictures the person already chose are kept.
async function ensurePictures(vault: string, plan: VideoPlan, format: Format): Promise<Scene[]> {
  const style = brandStyle(readBrand(vault));
  return Promise.all(
    plan.scenes.map(async (scene, index) => {
      if (scene.image && existsSync(join(vault, scene.image))) return scene;
      const picture = await renderPicture([{ type: 'text', text: `${scene.picture}\n\n${style} No text or letters.` }], format);
      const image = `${plan.path}/scene-${index + 1}.png`;
      await sharp(picture).toFile(join(vault, image));
      return { ...scene, image };
    }),
  );
}

// Each scene slowly zooms in under its caption, then the clips are joined end to end.
type ClipJob = { vault: string; plan: VideoPlan; scene: Scene; index: number; format: Format };

async function renderClip({ vault, plan, scene, index, format }: ClipJob): Promise<string> {
  const caption = join(vault, plan.path, `caption-${index + 1}.png`);
  await sharp(Buffer.from(captionSvg(scene.caption, readBrand(vault), format)))
    .png()
    .toFile(caption);
  const clip = join(vault, plan.path, `clip-${index + 1}.mp4`);
  const frames = Math.round(scene.seconds * FPS);
  const zoom = `scale=${format.width * 2}:-2,zoompan=z='min(zoom+${ZOOM_STEP},${MAX_ZOOM})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${format.width}x${format.height}:fps=${FPS}`;
  await run([
    LOOP,
    '1',
    '-i',
    join(vault, scene.image),
    LOOP,
    '1',
    '-i',
    caption,
    '-filter_complex',
    `[0]${zoom}[bg];[bg][1]overlay=0:0,format=yuv420p`,
    '-t',
    String(scene.seconds),
    '-r',
    String(FPS),
    clip,
  ]);
  return clip;
}

export async function renderVideo(vault: string, planPath: string): Promise<Creation> {
  if (!hasCommand(FFMPEG)) throw new NyxError('errors.noFfmpeg');
  const plan = readPlan(vault, planPath);
  const format = requireFormat(plan.format);
  const scenes = await ensurePictures(vault, plan, format);
  savePlan(vault, { ...plan, scenes });
  const clips: string[] = [];
  for (const [index, scene] of scenes.entries()) clips.push(await renderClip({ vault, plan, scene, index, format }));
  const list = join(vault, plan.path, 'clips.txt');
  writeFileSync(list, clips.map((clip) => `file '${clip.replace(/'/g, "'\\''")}'`).join('\n'));
  const out = join(vault, plan.path, VIDEO_FILE);
  const total = scenes.reduce((sum, scene) => sum + scene.seconds, 0);
  const music = plan.music && existsSync(join(vault, plan.music)) ? join(vault, plan.music) : null;
  const audio = music
    ? ['-i', music, '-af', `afade=t=out:st=${Math.max(0, total - MUSIC_FADE_SECONDS)}:d=${MUSIC_FADE_SECONDS}`, AUDIO_CODEC, 'aac', '-shortest']
    : [];
  await run(['-f', 'concat', '-safe', '0', '-i', list, ...audio, VIDEO_CODEC, 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
  // Clips and caption layers are only steps; the scene pictures and plan stay so the video can be made again.
  for (const file of [...clips, list, ...scenes.map((_, index) => join(vault, plan.path, `caption-${index + 1}.png`))]) rmSync(file, { force: true });
  return recordCreation(vault, { kind: 'video', title: plan.title, prompt: plan.path, files: [`${plan.path}/${VIDEO_FILE}`] });
}
