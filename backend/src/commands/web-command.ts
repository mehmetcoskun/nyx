import { join } from 'node:path';
import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionFlag, optionNumber, optionText, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { installPackages } from '#src/setup/install-packages';
import { repoRoot } from '#src/setup/tool-paths';
import { runProcess } from '#src/system/run-process';
import { requireVault } from '#src/vault/current-vault';
import { hasBuild } from '#src/web/static-files';
import { startServer } from '#src/web/web-server';

const ANY_FREE_PORT = 0;
const DEFAULT_IDLE_MINUTES = 5;
const MINUTE_MS = 60_000;
const OPENERS: Partial<Record<NodeJS.Platform, [string, string[]]>> = { darwin: ['open', []], win32: ['cmd', ['/c', 'start', '']] };
const LINUX_OPENER: [string, string[]] = ['xdg-open', []];

function frontendDir(): string {
  return join(repoRoot(), 'frontend');
}

// The page is built once on first use and again after nyx update, never on every start.
function ensureBuild(isRebuild: boolean): string {
  const distDir = join(frontendDir(), 'dist');
  if (hasBuild(distDir) && !isRebuild) return distDir;
  writeLine(t('web.building'));
  installPackages(frontendDir());
  const result = runProcess('bun', ['run', 'build'], frontendDir());
  if (!result.isOk) throw new NyxError('errors.buildFailed', { detail: result.output });
  return distDir;
}

function openBrowser(url: string): void {
  const [command, args] = OPENERS[process.platform] ?? LINUX_OPENER;
  runProcess(command, [...args, url]);
}

export const webCommand: Command = {
  name: 'web',
  run: async (args) => {
    const parsed = parseOptions(args, { port: { type: 'string' }, 'no-open': { type: 'boolean' }, rebuild: { type: 'boolean' }, idle: { type: 'string' } });
    const vault = requireVault();
    const distDir = ensureBuild(optionFlag(parsed, 'rebuild'));
    const idleMinutes = optionNumber(parsed, 'idle', DEFAULT_IDLE_MINUTES);
    const port = optionText(parsed, 'port') === null ? ANY_FREE_PORT : optionNumber(parsed, 'port', ANY_FREE_PORT);
    const server = startServer({ vault, port, distDir, idleMs: idleMinutes * MINUTE_MS });
    writeLine(t('web.ready', { url: server.url, minutes: idleMinutes }));
    if (!optionFlag(parsed, 'no-open')) openBrowser(server.url);
    await server.closed;
    writeLine(t('web.closed'));
  },
};
