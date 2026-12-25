import { runProcess } from '#src/system/run-process';
import { SECONDS_PER_MINUTE } from './units';

export type ProcessRow = { pid: number; parent: number; memory: number; cpuSeconds: number; path: string };

const ROW = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s+(.+)$/;
const BYTES_PER_KILOBYTE = 1024;

// Processor time looks like 709:40.12; some languages print the fraction with a comma.
function toSeconds(time: string): number {
  return time
    .replace(',', '.')
    .split(':')
    .reduce((total, part) => total * SECONDS_PER_MINUTE + Number(part), 0);
}

export function parseProcessList(output: string): ProcessRow[] {
  return output.split('\n').flatMap((line) => {
    const [, pid, parent, kilobytes, time = '', path = ''] = ROW.exec(line) ?? [];
    if (!pid) return [];
    // A login shell carries a dash in front of its name.
    const cleanPath = path.trim().replace(/^-/, '');
    return [{ pid: Number(pid), parent: Number(parent), memory: Number(kilobytes) * BYTES_PER_KILOBYTE, cpuSeconds: toSeconds(time), path: cleanPath }];
  });
}

export function listProcesses(): ProcessRow[] {
  return parseProcessList(runProcess('ps', ['-Axo', 'pid=,ppid=,rss=,time=,comm=']).output);
}
