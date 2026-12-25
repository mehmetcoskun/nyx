import type { ProcessUsage } from './machine-reader';
import { decodeText, TEXT_ADDRESS_OFFSET, type WindowsCalls } from './windows-calls';

type ProcessEntry = { pid: number; parent: number; created: bigint; memory: number; cpuSeconds: number; name: string };

const PROCESS_TABLE = 5;
const PROCESS_PATH = 88;
const TABLE_TOO_SMALL = 0xc0000004 | 0;
const FIRST_TABLE_BYTES = 1_048_576;
const MOST_TABLE_BYTES = 67_108_864;
const PATH_BYTES = 2048;
const GROWTH = 2;
const TICKS_PER_SECOND = 1e7;
// Positions in SYSTEM_PROCESS_INFORMATION on 64-bit Windows.
const ENTRY = { memory: 0x08, created: 0x20, userTime: 0x28, kernelTime: 0x30, name: 0x38, pid: 0x50, parent: 0x58 };
// Positions in SYSTEM_PROCESS_ID_INFORMATION.
const PATH_REQUEST = { bytes: 24, text: 8, capacity: 10 };

function readEntry(table: DataView, at: number, address: bigint): ProcessEntry {
  const nameBytes = table.getUint16(at + ENTRY.name, true);
  const nameAt = Number(table.getBigUint64(at + ENTRY.name + TEXT_ADDRESS_OFFSET, true) - address);
  const ticks = table.getBigInt64(at + ENTRY.userTime, true) + table.getBigInt64(at + ENTRY.kernelTime, true);
  return {
    pid: Number(table.getBigUint64(at + ENTRY.pid, true)),
    parent: Number(table.getBigUint64(at + ENTRY.parent, true)),
    created: table.getBigInt64(at + ENTRY.created, true),
    memory: Number(table.getBigInt64(at + ENTRY.memory, true)),
    cpuSeconds: Number(ticks) / TICKS_PER_SECOND,
    name: nameBytes === 0 ? '' : decodeText(new Uint8Array(table.buffer, table.byteOffset + nameAt, nameBytes)),
  };
}

// `address` is where Windows wrote the table; the names inside it are given as addresses too.
export function parseProcessTable(table: DataView, address: bigint): ProcessEntry[] {
  const entries: ProcessEntry[] = [];
  for (let at = 0, step = -1; step !== 0; at += step) {
    entries.push(readEntry(table, at, address));
    step = table.getUint32(at, true);
  }
  const created = new Map(entries.map((entry) => [entry.pid, entry.created]));
  // Process 0 only counts idle time. Windows reuses numbers, so a parent younger than its child is somebody else.
  return entries
    .filter((entry) => entry.pid !== 0)
    .map((entry) => ({ ...entry, parent: (created.get(entry.parent) ?? 0n) > entry.created ? 0 : entry.parent }));
}

function createPathReader({ NtQuerySystemInformation, ptr }: WindowsCalls): (pid: number) => string | null {
  const text = new Uint8Array(PATH_BYTES);
  const request = new DataView(new ArrayBuffer(PATH_REQUEST.bytes));
  return (pid) => {
    request.setBigUint64(0, BigInt(pid), true);
    request.setUint16(PATH_REQUEST.text, 0, true);
    request.setUint16(PATH_REQUEST.capacity, PATH_BYTES, true);
    request.setBigUint64(PATH_REQUEST.text + TEXT_ADDRESS_OFFSET, BigInt(ptr(text)), true);
    if (NtQuerySystemInformation(PROCESS_PATH, ptr(request), PATH_REQUEST.bytes, null) !== 0) return null;
    const length = request.getUint16(PATH_REQUEST.text, true);
    return length === 0 ? null : decodeText(text.subarray(0, length)).replaceAll('\\', '/');
  };
}

export function createProcessReader(calls: WindowsCalls): () => ProcessUsage[] {
  const readPath = createPathReader(calls);
  let table = new Uint8Array(FIRST_TABLE_BYTES);
  let paths = new Map<string, string>();
  const fill = (): boolean => {
    let status = calls.NtQuerySystemInformation(PROCESS_TABLE, calls.ptr(table), table.length, null);
    while (status === TABLE_TOO_SMALL && table.length < MOST_TABLE_BYTES) {
      table = new Uint8Array(table.length * GROWTH);
      status = calls.NtQuerySystemInformation(PROCESS_TABLE, calls.ptr(table), table.length, null);
    }
    return status === 0;
  };
  return () => {
    if (!fill()) return [];
    const seen = new Map<string, string>();
    const usages = parseProcessTable(new DataView(table.buffer), BigInt(calls.ptr(table))).map(({ created, name, ...entry }) => {
      const key = `${entry.pid}:${created}`;
      const path = paths.get(key) ?? readPath(entry.pid) ?? name;
      seen.set(key, path);
      return { ...entry, path, joules: null };
    });
    paths = seen;
    return usages;
  };
}
