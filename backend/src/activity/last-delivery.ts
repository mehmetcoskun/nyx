import { readJsonObject, readString, writeJsonObject } from '#src/config/json-file';
import { clip } from '#src/context/context-budget';
import type { SearchHit } from '#src/search/search-notes';
import { statePath } from '#src/vault/layout';

type DeliveredNote = { path: string; title: string; type: string; excerpt: string };
export type LastDelivery = { at: string; client: string; project: string | null; prompt: string; notes: DeliveredNote[]; skipped: DeliveredNote[] };

const LAST_DELIVERY_FILE = 'last-delivery.json';
// Enough of the message to recognise it; the full prompt stays with the agent.
const PROMPT_PREVIEW_LENGTH = 200;

function toNote(hit: SearchHit): DeliveredNote {
  return { path: hit.path, title: hit.title, type: hit.type, excerpt: hit.excerpt };
}

function readNotes(value: unknown): DeliveredNote[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item: unknown) => {
    if (typeof item !== 'object' || item === null) return [];
    const record = Object.fromEntries(Object.entries(item));
    const [path, title, type, excerpt] = ['path', 'title', 'type', 'excerpt'].map((key) => readString(record, key) ?? '');
    return path ? [{ path, title: title ?? '', type: type ?? '', excerpt: excerpt ?? '' }] : [];
  });
}

export function recordDelivery(vault: string, delivery: Omit<LastDelivery, 'notes' | 'skipped'> & { hits: SearchHit[]; skipped: SearchHit[] }): void {
  const { hits, skipped, ...rest } = delivery;
  writeJsonObject(statePath(vault, LAST_DELIVERY_FILE), {
    ...rest,
    prompt: clip(rest.prompt, PROMPT_PREVIEW_LENGTH),
    notes: hits.map(toNote),
    skipped: skipped.map(toNote),
  });
}

export function readLastDelivery(vault: string): LastDelivery | null {
  const stored = readJsonObject(statePath(vault, LAST_DELIVERY_FILE));
  const at = readString(stored, 'at');
  if (!at) return null;
  return {
    at,
    client: readString(stored, 'client') ?? '',
    project: readString(stored, 'project'),
    prompt: readString(stored, 'prompt') ?? '',
    notes: readNotes(stored['notes']),
    skipped: readNotes(stored['skipped']),
  };
}
