import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { isJsonObject, readJsonObject, readString, type JsonObject } from '#src/config/json-file';
import { SESSION_LOG, SESSIONS_DIR } from '#src/hooks/session-state';
import { statePath } from '#src/vault/layout';

export type SessionRecord = {
  id: string;
  client: string;
  project: string | null;
  cwd: string;
  started: string;
  ended: string | null;
  prompts: number;
  delivered: number;
};

const JSON_EXTENSION = '.json';

function readCount(source: JsonObject, key: string): number {
  const value = source[key];
  if (Array.isArray(value)) return value.length;
  return typeof value === 'number' ? value : 0;
}

function toRecord(source: JsonObject, id: string, isOpen: boolean): SessionRecord {
  return {
    id: readString(source, 'id') ?? id,
    client: readString(source, 'client') ?? '',
    project: readString(source, 'project'),
    cwd: readString(source, 'cwd') ?? '',
    started: readString(source, 'started') ?? '',
    ended: isOpen ? null : readString(source, 'ended'),
    prompts: readCount(source, 'prompts'),
    delivered: readCount(source, 'delivered'),
  };
}

function readLog(vault: string): SessionRecord[] {
  const log = statePath(vault, SESSION_LOG);
  if (!existsSync(log)) return [];
  return readFileSync(log, 'utf8')
    .split('\n')
    .flatMap((line) => {
      if (line.trim().length === 0) return [];
      try {
        const parsed: unknown = JSON.parse(line);
        return isJsonObject(parsed) ? [toRecord(parsed, '', false)] : [];
      } catch {
        return [];
      }
    });
}

function readOpen(vault: string): SessionRecord[] {
  const dir = statePath(vault, SESSIONS_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(JSON_EXTENSION))
    .map((name) => toRecord(readJsonObject(`${dir}/${name}`), name.slice(0, -JSON_EXTENSION.length), true));
}

// Newest first; sessions still running have no end time yet.
export function listSessions(vault: string): SessionRecord[] {
  return [...readLog(vault), ...readOpen(vault)]
    .filter((session) => session.started.length > 0)
    .sort((left, right) => right.started.localeCompare(left.started));
}
