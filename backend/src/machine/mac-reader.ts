import { runProcess } from '#src/system/run-process';
import type { MachineReader } from './machine-reader';
import { readPower } from './power-reading';
import { openEnergyReader } from './process-energy';
import { listProcesses } from './process-list';
import { MAC_NAMES } from './program-names';

const LINE_KINDS = { pid: 'p', folder: 'n' };

// lsof prints one field per line: p<pid>, then n<folder>.
export function parseFolders(output: string): Map<number, string> {
  const folders = new Map<number, string>();
  let pid = 0;
  for (const line of output.split('\n')) {
    if (line.startsWith(LINE_KINDS.pid)) pid = Number(line.slice(1));
    if (line.startsWith(LINE_KINDS.folder)) folders.set(pid, line.slice(1));
  }
  return folders;
}

export async function openMacReader(): Promise<MachineReader> {
  const readEnergy = await openEnergyReader();
  return {
    names: MAC_NAMES,
    hasProgramPower: true,
    readProcesses: () =>
      listProcesses().map((row) => {
        const used = readEnergy(row.pid);
        return { ...row, memory: used?.memory ?? row.memory, joules: used?.joules ?? null };
      }),
    readPower,
    readFolder: (pid) => parseFolders(runProcess('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fpn']).output).get(pid) ?? null,
  };
}
