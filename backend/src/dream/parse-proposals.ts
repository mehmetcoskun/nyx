import { isJsonObject } from '#src/config/json-file';
import { readJsonArray } from '#src/openrouter/json-reply';
import { isNoteType, type NoteType } from '#src/vault/layout';

export type Proposal = { type: NoteType; title: string; body: string; project: string | null; evidence: string };

const ALLOWED: ReadonlySet<NoteType> = new Set(['rule', 'decision', 'note']);

function readText(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === 'string' ? value.trim() : '';
}

// Each proposal is checked field by field; anything malformed is dropped.
export function parseProposals(reply: string): Proposal[] {
  return readJsonArray(reply)
    .filter(isJsonObject)
    .flatMap((item) => {
      const type = readText(item, 'type');
      const title = readText(item, 'title');
      const body = readText(item, 'body');
      if (!isNoteType(type) || !ALLOWED.has(type) || title.length === 0 || body.length === 0) return [];
      return [{ type, title, body, project: readText(item, 'project') || null, evidence: readText(item, 'evidence') }];
    });
}
