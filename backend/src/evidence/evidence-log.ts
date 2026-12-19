import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { isJsonObject } from '#src/config/json-file';
import { statePath } from '#src/vault/layout';
import type { Violation } from './rule-checks';

export type EvidenceRecord = Violation & { at: string; client: string; project: string | null };

const EVIDENCE_LOG = 'evidence.jsonl';
const SHOWN_RECORDS = 50;

export function recordViolations(vault: string, records: EvidenceRecord[]): void {
  if (records.length === 0) return;
  const log = statePath(vault, EVIDENCE_LOG);
  mkdirSync(dirname(log), { recursive: true });
  appendFileSync(log, records.map((record) => `${JSON.stringify(record)}\n`).join(''));
}

function toRecord(value: unknown): EvidenceRecord[] {
  if (!isJsonObject(value)) return [];
  const { at, client, project, rule, path, scope, evidence } = value;
  if (typeof at !== 'string' || typeof rule !== 'string' || typeof evidence !== 'string') return [];
  return [
    {
      at,
      client: typeof client === 'string' ? client : '',
      project: typeof project === 'string' ? project : null,
      rule,
      path: typeof path === 'string' ? path : '',
      scope: typeof scope === 'string' ? scope : '',
      evidence,
    },
  ];
}

export function listViolations(vault: string): EvidenceRecord[] {
  const log = statePath(vault, EVIDENCE_LOG);
  if (!existsSync(log)) return [];
  return readFileSync(log, 'utf8')
    .split('\n')
    .flatMap((line) => {
      try {
        return toRecord(JSON.parse(line));
      } catch {
        return [];
      }
    })
    .reverse()
    .slice(0, SHOWN_RECORDS);
}
