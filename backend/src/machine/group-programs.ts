import { basename } from 'node:path';

export type ProcessLoad = { pid: number; parent: number; path: string; watts: number | null; cpu: number; memory: number };
type ProgramPart = { name: string; count: number; watts: number | null; cpu: number; memory: number };
export type Program = {
  id: string;
  name: string;
  kind: 'agent' | 'app' | 'system';
  project: string | null;
  watts: number | null;
  cpu: number;
  memory: number;
  parts: ProgramPart[];
};
type Owner = Pick<Program, 'name' | 'kind'> & { root: number };
type GroupOptions = { nyxPid: number; projectOf: (pid: number) => string | null };

const AGENTS = [
  { name: 'Claude', path: /(^|\/)claude$|\/claude\/versions\// },
  { name: 'Codex', path: /(^|\/)codex$/ },
];
const APP = /\/([^/]+)\.app\//;
const SYSTEM_APP = /^\/System\/Applications\//;
const SYSTEM = /^\/(System|usr\/(libexec|sbin)|sbin|Library\/Apple)\//;

function ownName({ path }: ProcessLoad): Pick<Program, 'name' | 'kind'> | null {
  if (SYSTEM.test(path) && !SYSTEM_APP.test(path)) return { name: 'macOS', kind: 'system' };
  const app = APP.exec(path)?.[1];
  return app ? { name: app, kind: 'app' } : null;
}

function agentName(load: ProcessLoad, nyxPid: number): string | null {
  if (load.pid === nyxPid) return 'Nyx';
  return AGENTS.find((agent) => agent.path.test(load.path))?.name ?? null;
}

function ancestry(load: ProcessLoad, byPid: Map<number, ProcessLoad>): ProcessLoad[] {
  const line = [load];
  const seen = new Set([load.pid]);
  for (let next = byPid.get(load.parent); next && !seen.has(next.pid); next = byPid.get(next.parent)) {
    seen.add(next.pid);
    line.push(next);
  }
  return line;
}

// What an agent starts counts as the agent's; anything else belongs to the closest app above it.
function findOwner(load: ProcessLoad, byPid: Map<number, ProcessLoad>, nyxPid: number): Owner {
  const line = ancestry(load, byPid);
  for (const step of line) {
    const agent = agentName(step, nyxPid);
    if (agent) return { name: agent, kind: 'agent', root: step.pid };
  }
  for (const step of line) {
    const own = ownName(step);
    if (own) return { ...own, root: step.pid };
  }
  return { name: basename(load.path), kind: 'app', root: load.pid };
}

function addWatts(left: number | null, right: number | null): number | null {
  return left === null && right === null ? null : (left ?? 0) + (right ?? 0);
}

function addPart(parts: ProgramPart[], load: ProcessLoad): void {
  const name = basename(load.path);
  const part = parts.find((entry) => entry.name === name);
  if (!part) {
    parts.push({ name, count: 1, watts: load.watts, cpu: load.cpu, memory: load.memory });
    return;
  }
  part.count += 1;
  part.watts = addWatts(part.watts, load.watts);
  part.cpu += load.cpu;
  part.memory += load.memory;
}

// Sessions of the same agent in the same project are one row; twelve rows named Claude would say nothing.
export function groupPrograms(loads: ProcessLoad[], { nyxPid, projectOf }: GroupOptions): Program[] {
  const byPid = new Map(loads.map((load) => [load.pid, load]));
  const programs = new Map<string, Program>();
  for (const load of loads) {
    const owner = findOwner(load, byPid, nyxPid);
    const project = owner.kind === 'agent' && owner.root !== nyxPid ? projectOf(owner.root) : null;
    const id = [owner.kind, owner.name, project ?? ''].join(':');
    const program = programs.get(id) ?? { id, name: owner.name, kind: owner.kind, project, watts: null, cpu: 0, memory: 0, parts: [] };
    program.watts = addWatts(program.watts, load.watts);
    program.cpu += load.cpu;
    program.memory += load.memory;
    addPart(program.parts, load);
    programs.set(id, program);
  }
  return [...programs.values()];
}
