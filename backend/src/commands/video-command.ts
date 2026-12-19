import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionText, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { requireVault } from '#src/vault/current-vault';
import { renderVideo } from '#src/video/render-video';
import { planVideo, readPlan, savePlan } from '#src/video/video-plan';

const DEFAULT_SCENES = 5;

// With a topic it plans and renders in one go; with --plan it renders a plan the person edited by hand.
export const videoCommand: Command = {
  name: 'video',
  run: async (args) => {
    const parsed = parseOptions(args, { scenes: { type: 'string' }, format: { type: 'string' }, plan: { type: 'string' }, music: { type: 'string' } });
    const vault = requireVault();
    let path = optionText(parsed, 'plan');
    if (path === null) {
      const topic = parsed.positionals.join(' ').trim();
      if (topic.length === 0) throw new NyxError('errors.missingOption', { option: 'topic' });
      path = (await planVideo(vault, topic, Number(optionText(parsed, 'scenes') ?? DEFAULT_SCENES), optionText(parsed, 'format') ?? 'story')).path;
      writeLine(t('studio.planned', { path }));
    }
    const music = optionText(parsed, 'music');
    if (music !== null) savePlan(vault, { ...readPlan(vault, path), music });
    const creation = await renderVideo(vault, path);
    for (const file of creation.files) writeLine(t('studio.made', { path: file }));
  },
};
