import type { MachineReader } from './machine-reader';
import { WINDOWS_NAMES } from './program-names';
import { readBattery } from './windows-battery';
import { openWindowsCalls } from './windows-calls';
import { readWindowsFolder } from './windows-folder';
import { createProcessReader } from './windows-processes';

export async function openWindowsReader(): Promise<MachineReader> {
  const calls = await openWindowsCalls();
  return {
    names: WINDOWS_NAMES,
    // Windows shows a program's power only as words such as "low", never as a number.
    hasProgramPower: false,
    readProcesses: createProcessReader(calls),
    readPower: () => readBattery(calls),
    readFolder: (pid) => readWindowsFolder(calls, pid),
  };
}
