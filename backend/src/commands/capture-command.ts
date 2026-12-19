import { createCapture, processCapture } from '#src/capture/captures';
import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { readStdin } from '#src/cli/read-stdin';
import { findProject } from '#src/context/find-project';
import { t } from '#src/locales/translate';
import { requireVault } from '#src/vault/current-vault';

// The terminal waits for a page to be read, so the agent that captured it sees the result in one step.
export const captureCommand: Command = {
  name: 'capture',
  run: async (args) => {
    const parsed = parseOptions(args, { project: { type: 'string' } });
    const input = parsed.positionals.join(' ').trim() || (await readStdin()).trim();
    if (input.length === 0) throw new NyxError('errors.emptyCapture');
    const vault = requireVault();
    const project = optionText(parsed, 'project') ?? findProject(vault, process.cwd())?.title ?? null;
    const created = createCapture(vault, { input, project });
    const capture = await processCapture(vault, created.id);
    writeLine(t(`capture.${capture.status}`, { title: capture.title, error: capture.error ?? '' }));
  },
};
