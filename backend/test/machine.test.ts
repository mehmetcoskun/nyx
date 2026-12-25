import { describe, expect, it } from 'vitest';
import { groupPrograms, type ProcessLoad } from '#src/machine/group-programs';
import { parseFolders } from '#src/machine/mac-reader';
import { compareSamples, type Sample } from '#src/machine/measure-machine';
import { parsePower } from '#src/machine/power-reading';
import { parseProcessList } from '#src/machine/process-list';
import { MAC_NAMES } from '#src/machine/program-names';

const NYX_PID = 900;

function load(pid: number, parent: number, path: string, watts: number | null = 1): ProcessLoad {
  return { pid, parent, path, watts, cpu: 2, memory: 10 };
}

function group(loads: ProcessLoad[]) {
  const programs = groupPrograms(loads, { nyxPid: NYX_PID, names: MAC_NAMES, projectOf: (pid) => (pid === 10 || pid === 20 ? 'Shop' : null) });
  return Object.fromEntries(programs.map((program) => [program.id, program]));
}

function sample(at: number, rows: [number, number, number | null][]): Sample {
  const processes = rows.map(([pid, cpuSeconds, joules]) => [pid, { pid, parent: 1, memory: 0, path: 'bun', cpuSeconds, joules }] as const);
  return { at, processes: new Map(processes) };
}

describe('machine', () => {
  it('reads processes whose names hold spaces and whose time uses a comma', () => {
    const rows = parseProcessList('  12     1  2048  709:40.50 /Applications/My App.app/Contents/MacOS/My App\n 13 12 1 0:01,25 -zsh\n\n');
    expect(rows).toEqual([
      { pid: 12, parent: 1, memory: 2_097_152, cpuSeconds: 42_580.5, path: '/Applications/My App.app/Contents/MacOS/My App' },
      { pid: 13, parent: 12, memory: 1024, cpuSeconds: 1.25, path: 'zsh' },
    ]);
  });

  it('gives an agent everything it started and joins sessions of one project', () => {
    const programs = group([load(1, 0, '/sbin/launchd', null), load(10, 5, 'claude'), load(11, 10, '/bin/zsh'), load(12, 11, 'bun'), load(20, 5, 'claude')]);
    expect(programs['agent:Claude:Shop']).toMatchObject({ watts: 4, cpu: 8, memory: 40, project: 'Shop' });
    expect(programs['agent:Claude:Shop']?.parts.find((part) => part.name === 'claude')?.count).toBe(2);
    expect(programs['system:macOS:']?.watts).toBeNull();
  });

  it('joins the helpers of an app, keeps system apps apart and knows its own server', () => {
    const programs = group([
      load(5, 1, '/Applications/Term.app/Contents/MacOS/Term'),
      load(6, 5, '/Applications/Term.app/Contents/Frameworks/Term Helper.app/Contents/MacOS/Term Helper'),
      load(7, 5, '/bin/zsh'),
      load(8, 1, '/System/Applications/Mail.app/Contents/MacOS/Mail'),
      load(NYX_PID, 7, 'bun'),
    ]);
    expect(programs['app:Term:']?.cpu).toBe(6);
    expect(Object.keys(programs).sort()).toEqual(['agent:Nyx:', 'app:Mail:', 'app:Term:']);
  });

  it('turns two readings into watts and a share of all cores', () => {
    const first = sample(0, [
      [1, 10, 100],
      [2, 50, 90],
      [4, 1, null],
    ]);
    const last = sample(2000, [
      [1, 12, 106],
      [2, 1, 4],
      [3, 4, 2],
      [4, 1, null],
    ]);
    const loads = compareSamples(first, last, 10);
    expect(loads.map(({ pid, watts, cpu }) => [pid, watts, cpu])).toEqual([
      [1, 3, 10],
      [2, 2, 5],
      [3, 1, 20],
      [4, null, 0],
    ]);
  });

  it('reads the power of the whole computer and stays unknown without a battery', () => {
    const output = '"TimeRemaining" = 65535\n"IsCharging" = Yes\n"CurrentCapacity" = 12\n"PowerTelemetryData" = {"SystemLoad"=27785,"SystemPowerIn"=0}';
    expect(parsePower(output)).toEqual({ watts: 27.785, battery: 12, isCharging: true, minutesLeft: null });
    expect(parsePower('')).toEqual({ watts: null, battery: null, isCharging: false, minutesLeft: null });
  });

  it('finds the folder each session was opened in', () => {
    expect([...parseFolders('p12\nfcwd\nn/work/shop\np13\nfcwd\nn/work/my app\n')]).toEqual([
      [12, '/work/shop'],
      [13, '/work/my app'],
    ]);
  });
});
