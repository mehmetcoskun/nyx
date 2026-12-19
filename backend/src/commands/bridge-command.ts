import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { buildPack } from '#src/bridge/build-pack';
import type { Command } from '#src/cli/command';
import { writeLine } from '#src/cli/output';
import { optionFlag, optionText, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { copyToClipboard } from '#src/system/clipboard';
import { today } from '#src/text/dates';
import { requireVault } from '#src/vault/current-vault';
import { statePath } from '#src/vault/layout';

// The answer comes back through nyx import, which already reads the same note blocks.
export const bridgeCommand: Command = {
  name: 'bridge',
  run: (args) => {
    const parsed = parseOptions(args, { project: { type: 'string' }, out: { type: 'string' }, copy: { type: 'boolean' } });
    const vault = requireVault();
    const pack = buildPack(vault, optionText(parsed, 'project'));
    const out = resolve(optionText(parsed, 'out') ?? statePath(vault, `bridge/nyx-${today()}.md`));
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, pack.text);
    writeLine(t('bridge.written', { path: out, included: pack.included, left: pack.left }));
    if (optionFlag(parsed, 'copy')) writeLine(copyToClipboard(pack.text) ? t('bridge.copied') : t('import.copyFailed'));
    writeLine(t('bridge.next'));
  },
};
