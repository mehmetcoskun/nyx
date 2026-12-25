import { availableParallelism, totalmem } from 'node:os';
import { groupPrograms, type ProcessLoad, type Program } from './group-programs';
import { openMacReader } from './mac-reader';
import type { MachineReader, PowerReading, ProcessUsage } from './machine-reader';
import { readProject } from './session-folders';
import { PERCENT } from './units';
import { openWindowsReader } from './windows-reader';

export type Sample = { at: number; processes: Map<number, ProcessUsage> };
export type MachineReport = { isSupported: boolean; hasProgramPower: boolean; power: PowerReading; totalMemory: number; programs: Program[] };

const OPENERS: Partial<Record<NodeJS.Platform, () => Promise<MachineReader>>> = { darwin: openMacReader, win32: openWindowsReader };
const WINDOW_MS = 6000;
const FRESH_MS = 900;
const FIRST_WAIT_MS = 1000;
const MS_PER_SECOND = 1000;
const NO_POWER: PowerReading = { watts: null, battery: null, isCharging: false, minutesLeft: null };

// Lives only in memory while the page asks; nothing is written to disk.
let samples: Sample[] = [];
let opened: Promise<MachineReader> | null = null;

function takeSample(reader: MachineReader): Sample {
  return { at: Date.now(), processes: new Map(reader.readProcesses().map((usage) => [usage.pid, usage])) };
}

// A program that started inside the window spent everything it has within it, and a reused number starts over.
function spent(now: number, before: number | undefined): number {
  return before === undefined || now < before ? now : now - before;
}

export function compareSamples(first: Sample, last: Sample, cores: number): ProcessLoad[] {
  const seconds = (last.at - first.at) / MS_PER_SECOND;
  return [...last.processes.values()].map((usage) => {
    const before = first.processes.get(usage.pid);
    return {
      pid: usage.pid,
      parent: usage.parent,
      path: usage.path,
      memory: usage.memory,
      cpu: (spent(usage.cpuSeconds, before?.cpuSeconds) / seconds / cores) * PERCENT,
      watts: usage.joules === null ? null : spent(usage.joules, before?.joules ?? undefined) / seconds,
    };
  });
}

async function refreshSamples(reader: MachineReader): Promise<void> {
  const now = Date.now();
  samples = samples.filter((sample) => now - sample.at <= WINDOW_MS);
  if (samples.length === 0) {
    samples.push(takeSample(reader));
    await Bun.sleep(FIRST_WAIT_MS);
  }
  const newest = samples.at(-1);
  if (samples.length === 1 || !newest || Date.now() - newest.at > FRESH_MS) samples.push(takeSample(reader));
}

export async function measureMachine(vault: string): Promise<MachineReport> {
  const open = OPENERS[process.platform];
  if (!open) return { isSupported: false, hasProgramPower: false, power: NO_POWER, totalMemory: totalmem(), programs: [] };
  opened ??= open();
  const reader = await opened;
  await refreshSamples(reader);
  const [first] = samples;
  const last = samples.at(-1);
  const loads = first && last && last.at > first.at ? compareSamples(first, last, availableParallelism()) : [];
  const projectOf = (pid: number) => readProject(vault, pid, reader.readFolder);
  const programs = groupPrograms(loads, { nyxPid: process.pid, names: reader.names, projectOf });
  return { isSupported: true, hasProgramPower: reader.hasProgramPower, power: reader.readPower(), totalMemory: totalmem(), programs };
}
