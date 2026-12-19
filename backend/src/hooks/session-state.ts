import { appendFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { readJsonObject, readString, writeJsonObject } from '#src/config/json-file';
import { slugify } from '#src/text/slugify';
import { statePath } from '#src/vault/layout';

export type SessionState = { client: string; cwd: string; project: string | null; started: string; prompts: number; delivered: string[] };
type SessionStart = Omit<SessionState, 'delivered' | 'prompts'>;

export const SESSIONS_DIR = 'sessions';
export const SESSION_LOG = 'session-log.jsonl';

function sessionFile(vault: string, sessionId: string): string {
  return statePath(vault, `${SESSIONS_DIR}/${slugify(sessionId) || 'unknown'}.json`);
}

export function readSession(vault: string, sessionId: string, fallback: SessionStart): SessionState {
  const stored = readJsonObject(sessionFile(vault, sessionId));
  const delivered = stored['delivered'];
  const prompts = stored['prompts'];
  return {
    client: readString(stored, 'client') ?? fallback.client,
    cwd: readString(stored, 'cwd') ?? fallback.cwd,
    project: readString(stored, 'project') ?? fallback.project,
    started: readString(stored, 'started') ?? fallback.started,
    prompts: typeof prompts === 'number' ? prompts : 0,
    delivered: Array.isArray(delivered) ? delivered.filter((path) => typeof path === 'string') : [],
  };
}

export function writeSession(vault: string, sessionId: string, state: SessionState): void {
  writeJsonObject(sessionFile(vault, sessionId), { ...state });
}

// A finished session leaves one line in the log; its working file is no longer needed.
export function closeSession(vault: string, sessionId: string, state: SessionState, ended: string): void {
  const log = statePath(vault, SESSION_LOG);
  mkdirSync(dirname(log), { recursive: true });
  const { delivered, ...summary } = state;
  appendFileSync(log, `${JSON.stringify({ id: sessionId, ...summary, ended, delivered: delivered.length })}\n`);
  const file = sessionFile(vault, sessionId);
  if (existsSync(file)) rmSync(file);
}
