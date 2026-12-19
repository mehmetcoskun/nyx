import { resolve } from 'node:path';
import { detectCapture } from '#src/capture/detect-capture';
import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { describeMedia } from '#src/media/describe-media';

// Lets an agent watch a video, listen to audio or read an image or PDF and get the answer as text, without saving anything.
export const lookCommand: Command = {
  name: 'look',
  run: async (args) => {
    const parsed = parseOptions(args, { ask: { type: 'string' } });
    const input = parsed.positionals.join(' ').trim();
    const detected = detectCapture(input);
    const isReadable = detected.type !== 'text' && detected.type !== 'link' && detected.type !== 'file';
    if (!isReadable) throw new NyxError('errors.notMedia', { input });
    const question = optionText(parsed, 'ask') ?? undefined;
    writeLine(await describeMedia({ type: detected.type, file: detected.path ? resolve(detected.path) : null, url: detected.url, question }));
  },
};
