import { availableParallelism, totalmem } from 'node:os';
import { groupPrograms, type ProcessLoad, type Program } from './group-programs';
import { readPower, type PowerReading } from './power-reading';
import { openEnergyReader, type EnergyReader } from './process-energy';
import { listProcesses, type ProcessRow } from './process-list';
import { readProject } from './session-folders';

type Usage = ProcessRow & { joules: number | null };
export type Sample = { at: number; processes: Map<number, Usage> };
export type MachineReport = { isSupported: boolean; power: PowerReading; totalMemory: number; programs: Program[] };

const WINDOW_MS = 6000;
const FRESH_MS = 900;
const FIRST_WAIT_MS = 1000;
const MS_PER_SECOND = 1000;
const PERCENT = 100;
const NO_POWER: PowerReading = { watts: null, battery: null, isCharging: false, minutesLeft: null };

// Lives only in memory while the page asks; nothing is written to disk.
let samples: Sample[] = [];
let energy: Promise<EnergyReader> | null = null;

async function takeSample(): Promise<Sample> {
  energy ??= openEnergyReader();
  const read = await energy;
  const processes = listProcesses().map((row): [number, Usage] => {
    const used = read(row.pid);
    return [row.pid, { ...row, memory: used?.memory ?? row.memory, joules: used?.joules ?? null }];
  });
  return { at: Date.now(), processes: new Map(processes) };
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

async function refreshSamples(): Promise<void> {
  const now = Date.now();
  samples = samples.filter((sample) => now - sample.at <= WINDOW_MS);
  if (samples.length === 0) {
    samples.push(await takeSample());
    await Bun.sleep(FIRST_WAIT_MS);
  }
  const newest = samples.at(-1);
  if (samples.length === 1 || !newest || Date.now() - newest.at > FRESH_MS) samples.push(await takeSample());
}

export async function measureMachine(vault: string): Promise<MachineReport> {
  if (process.platform !== 'darwin') return { isSupported: false, power: NO_POWER, totalMemory: totalmem(), programs: [] };
  await refreshSamples();
  const [first] = samples;
  const last = samples.at(-1);
  const loads = first && last && last.at > first.at ? compareSamples(first, last, availableParallelism()) : [];
  const programs = groupPrograms(loads, { nyxPid: process.pid, projectOf: (pid) => readProject(vault, pid) });
  return { isSupported: true, power: readPower(), totalMemory: totalmem(), programs };
}
