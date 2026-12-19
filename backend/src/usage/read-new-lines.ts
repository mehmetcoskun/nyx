import { closeSync, openSync, readSync } from 'node:fs';

const NEWLINE = 0x0a;

// Logs only grow, so reading from the last offset sees each line once; a half-written last line waits for the next read.
export function readNewLines(path: string, offset: number, size: number): { lines: string[]; nextOffset: number } {
  if (size <= offset) return { lines: [], nextOffset: offset };
  const buffer = Buffer.alloc(size - offset);
  const handle = openSync(path, 'r');
  try {
    readSync(handle, buffer, 0, buffer.length, offset);
  } finally {
    closeSync(handle);
  }
  const end = buffer.lastIndexOf(NEWLINE);
  if (end === -1) return { lines: [], nextOffset: offset };
  const lines = buffer
    .subarray(0, end)
    .toString('utf8')
    .split('\n')
    .filter((line) => line.length > 0);
  return { lines, nextOffset: offset + end + 1 };
}
