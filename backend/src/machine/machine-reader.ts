import type { ProgramNames } from './program-names';

export type ProcessUsage = { pid: number; parent: number; memory: number; cpuSeconds: number; joules: number | null; path: string };
export type PowerReading = { watts: number | null; battery: number | null; isCharging: boolean; minutesLeft: number | null };

// Each system answers the same questions in its own way; the rest of the page does not know which one it runs on.
export type MachineReader = {
  names: ProgramNames;
  hasProgramPower: boolean;
  readProcesses: () => ProcessUsage[];
  readPower: () => PowerReading;
  readFolder: (pid: number) => string | null;
};
