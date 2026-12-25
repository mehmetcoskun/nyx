import { basename } from 'node:path';

export type ProgramName = { name: string; kind: 'agent' | 'app' | 'system' };
export type ProgramNames = {
  agentOf: (path: string) => string | null;
  // `isAncestor` is true while looking for the app that started a program.
  ownerOf: (path: string, isAncestor: boolean) => ProgramName | null;
  plainName: (path: string) => string;
};

const MAC_AGENTS = [
  { name: 'Claude', path: /(^|\/)claude$|\/claude\/versions\// },
  { name: 'Codex', path: /(^|\/)codex$/ },
];
const MAC_APP = /\/([^/]+)\.app\//;
const MAC_SYSTEM_APP = /^\/System\/Applications\//;
const MAC_SYSTEM = /^\/(System|usr\/(libexec|sbin)|sbin|Library\/Apple)\//;

export const MAC_NAMES: ProgramNames = {
  agentOf: (path) => MAC_AGENTS.find((agent) => agent.path.test(path))?.name ?? null,
  ownerOf: (path) => {
    if (MAC_SYSTEM.test(path) && !MAC_SYSTEM_APP.test(path)) return { name: 'macOS', kind: 'system' };
    const app = MAC_APP.exec(path)?.[1];
    return app ? { name: app, kind: 'app' } : null;
  },
  plainName: (path) => basename(path),
};

// The Claude desktop app has the same file name as Claude Code and is told apart by its folder.
const WINDOWS_AGENTS = [
  { name: 'Claude', path: /^(?!.*\/(AnthropicClaude|WindowsApps)\/).*\/claude\.exe$/i },
  { name: 'Codex', path: /\/codex\.exe$/i },
];
const WINDOWS_SYSTEM = /^\/Device\/[^/]+\/Windows\//i;
// These say nothing by themselves, so they count for the app that started them.
const WINDOWS_TOOL = /\/(cmd|powershell|pwsh|conhost|openconsole|bash|sh|git|node|bun|python)\.exe$/i;

function windowsPlainName(path: string): string {
  return basename(path).replace(/\.exe$/i, '');
}

export const WINDOWS_NAMES: ProgramNames = {
  agentOf: (path) => WINDOWS_AGENTS.find((agent) => agent.path.test(path))?.name ?? null,
  ownerOf: (path, isAncestor) => {
    if (WINDOWS_TOOL.test(path)) return null;
    // The kernel's own processes have a name but no file. Explorer starts nearly every app, so Windows never owns what it started.
    if (!path.includes('/') || WINDOWS_SYSTEM.test(path)) return isAncestor ? null : { name: 'Windows', kind: 'system' };
    return { name: windowsPlainName(path), kind: 'app' };
  },
  plainName: windowsPlainName,
};
