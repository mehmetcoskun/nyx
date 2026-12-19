export type UsageClient = 'claude' | 'codex';

export type TokenCounts = { input: number; cacheRead: number; cacheWrite: number; output: number };

// One model reply, already reduced to the fields the panel shows.
type UsageEntry = TokenCounts & { client: UsageClient; session: string; cwd: string; model: string; time: string };

export type ParsedLines = { entries: UsageEntry[]; prompts: { session: string; cwd: string; time: string; text: string }[] };

export function readNumber(source: unknown, key: string): number {
  if (typeof source !== 'object' || source === null) return 0;
  const value: unknown = Object.entries(source).find(([name]) => name === key)?.[1];
  return typeof value === 'number' ? value : 0;
}

export function readField(source: unknown, key: string): unknown {
  if (typeof source !== 'object' || source === null) return undefined;
  return Object.entries(source).find(([name]) => name === key)?.[1];
}

// Walks nested objects and arrays, so a deep field of an untyped reply can be read without casts.
export function readPath(source: unknown, ...keys: (string | number)[]): unknown {
  return keys.reduce<unknown>((value, key) => readField(value, String(key)), source);
}

export function readTextField(source: unknown, key: string): string {
  const value = readField(source, key);
  return typeof value === 'string' ? value : '';
}

export function parseLine(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}
