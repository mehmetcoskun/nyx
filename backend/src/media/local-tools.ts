import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readEnv } from '#src/config/env';
import { hasCommand, runProcessAsync } from '#src/system/run-process';

const AUDIO_RATE = '16000';
export const WHISPER = 'whisper-cli';
export const FFMPEG = 'ffmpeg';
const CHANNELS = '-ac';
export const VIDEO_CODEC = '-c:v';
export const AUDIO_CODEC = '-c:a';

async function run(command: string[]): Promise<boolean> {
  const [program, ...args] = command;
  return program ? (await runProcessAsync(program, args)).isOk : false;
}

// A whisper.cpp model file is large and chosen by the person, so its path comes from backend/.env.
export function whisperModel(): string | null {
  const path = readEnv('NYX_WHISPER_MODEL');
  return path && existsSync(path) && hasCommand(WHISPER) && hasCommand(FFMPEG) ? path : null;
}

// Without OpenRouter, speech is turned into text on this computer: ffmpeg makes 16 kHz mono audio, whisper-cli writes the text.
export async function transcribeLocally(file: string, language: string): Promise<string | null> {
  const model = whisperModel();
  if (!model) return null;
  const dir = mkdtempSync(join(tmpdir(), 'nyx-audio-'));
  try {
    const wav = join(dir, 'audio.wav');
    if (!(await run([FFMPEG, '-y', '-i', file, '-vn', CHANNELS, '1', '-ar', AUDIO_RATE, wav]))) return null;
    const out = join(dir, 'text');
    if (!(await run([WHISPER, '-m', model, '-l', language, '-nt', '-otxt', '-of', out, wav]))) return null;
    return readFileSync(`${out}.txt`, 'utf8').trim();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Long videos are made small before upload: low resolution and frame rate keep what a model needs to follow along.
export async function shrinkVideo(file: string, dir: string): Promise<string | null> {
  if (!hasCommand(FFMPEG)) return null;
  const out = join(dir, 'small.mp4');
  const isDone = await run([
    FFMPEG,
    '-y',
    '-i',
    file,
    '-vf',
    'scale=-2:480,fps=2',
    VIDEO_CODEC,
    'libx264',
    '-crf',
    '32',
    '-preset',
    'veryfast',
    AUDIO_CODEC,
    'aac',
    CHANNELS,
    '1',
    '-b:a',
    '32k',
    out,
  ]);
  return isDone ? out : null;
}
