import { describe, expect, it } from 'vitest';
import { groupPrograms, type ProcessLoad } from '#src/machine/group-programs';
import { WINDOWS_NAMES } from '#src/machine/program-names';
import { parseBattery } from '#src/machine/windows-battery';
import { parseProcessTable } from '#src/machine/windows-processes';

const ADDRESS = 0x7ff0_0000_0000n;
const ENTRY_BYTES = 0x140;
const NYX_PID = 900;
const DISK = '/Device/HarddiskVolume3';

type Row = { pid: number; parent: number; created: number; seconds: number; memory: number; name: string };

function table(rows: Row[]): DataView {
  const view = new DataView(new ArrayBuffer(rows.length * ENTRY_BYTES));
  rows.forEach((row, index) => {
    const at = index * ENTRY_BYTES;
    const nameAt = at + 0x100;
    view.setUint32(at, index === rows.length - 1 ? 0 : ENTRY_BYTES, true);
    view.setBigInt64(at + 0x08, BigInt(row.memory), true);
    view.setBigInt64(at + 0x20, BigInt(row.created), true);
    view.setBigInt64(at + 0x28, BigInt(row.seconds * 1e7), true);
    view.setUint16(at + 0x38, row.name.length * 2, true);
    view.setBigUint64(at + 0x40, ADDRESS + BigInt(nameAt), true);
    view.setBigUint64(at + 0x50, BigInt(row.pid), true);
    view.setBigUint64(at + 0x58, BigInt(row.parent), true);
    for (let place = 0; place < row.name.length; place += 1) view.setUint16(nameAt + place * 2, row.name.charCodeAt(place), true);
  });
  return view;
}

function battery(state: { flags: number[]; capacity: number; remaining: number; rate: number; seconds: number }): DataView {
  const view = new DataView(new ArrayBuffer(32));
  state.flags.forEach((flag, index) => view.setUint8(index, flag));
  view.setUint32(8, state.capacity, true);
  view.setUint32(12, state.remaining, true);
  view.setInt32(16, state.rate, true);
  view.setUint32(20, state.seconds, true);
  return view;
}

function load(pid: number, parent: number, path: string): ProcessLoad {
  return { pid, parent, path, watts: null, cpu: 2, memory: 10 };
}

describe('machine on Windows', () => {
  it('reads the process table, skips idle time and drops a parent whose number was reused', () => {
    const rows = parseProcessTable(
      table([
        { pid: 0, parent: 0, created: 0, seconds: 5000, memory: 8, name: '' },
        { pid: 4, parent: 0, created: 1, seconds: 3, memory: 64, name: 'System' },
        { pid: 40, parent: 60, created: 5, seconds: 2, memory: 4096, name: 'ışık.exe' },
        { pid: 60, parent: 4, created: 9, seconds: 1, memory: 128, name: 'b.exe' },
      ]),
      ADDRESS,
    );
    expect(rows.map(({ pid, parent, cpuSeconds, memory, name }) => [pid, parent, cpuSeconds, memory, name])).toEqual([
      [4, 0, 3, 64, 'System'],
      [40, 0, 2, 4096, 'ışık.exe'],
      [60, 4, 1, 128, 'b.exe'],
    ]);
  });

  it('names agents, apps and Windows itself, and gives command-line tools to the app that started them', () => {
    const programs = groupPrograms(
      [
        load(4, 0, 'System'),
        load(5, 4, `${DISK}/Windows/explorer.exe`),
        load(6, 5, `${DISK}/Users/me/AppData/Local/Programs/Microsoft VS Code/Code.exe`),
        load(7, 6, `${DISK}/Windows/System32/WindowsPowerShell/v1.0/powershell.exe`),
        load(8, 7, `${DISK}/Users/me/.local/bin/claude.exe`),
        load(9, 8, `${DISK}/Program Files/nodejs/node.exe`),
        load(10, 5, `${DISK}/Windows/System32/cmd.exe`),
        load(11, 5, `${DISK}/Users/me/AppData/Local/AnthropicClaude/claude.exe`),
        load(NYX_PID, 7, `${DISK}/Users/me/.bun/bin/bun.exe`),
      ],
      { nyxPid: NYX_PID, names: WINDOWS_NAMES, projectOf: (pid) => (pid === 8 ? 'Shop' : null) },
    );
    expect(Object.fromEntries(programs.map(({ id, cpu }) => [id, cpu]))).toEqual({
      'system:Windows:': 4,
      'app:Code:': 4,
      'agent:Claude:Shop': 4,
      'app:cmd:': 2,
      'app:claude:': 2,
      'agent:Nyx:': 2,
    });
  });

  it('knows the draw only on battery and stays unknown without one', () => {
    const drawing = battery({ flags: [0, 1, 0, 1], capacity: 50_000, remaining: 40_000, rate: -12_500, seconds: 7200 });
    expect(parseBattery(drawing)).toEqual({ watts: 12.5, battery: 80, isCharging: false, minutesLeft: 120 });
    const charging = battery({ flags: [1, 1, 1, 0], capacity: 50_000, remaining: 25_000, rate: 30_000, seconds: 0xffffffff });
    expect(parseBattery(charging)).toEqual({ watts: null, battery: 50, isCharging: true, minutesLeft: null });
    const none = battery({ flags: [1, 0, 0, 0], capacity: 0, remaining: 0, rate: 0, seconds: 0 });
    expect(parseBattery(none)).toEqual({ watts: null, battery: null, isCharging: false, minutesLeft: null });
  });
});
