import { isJsonObject } from '#src/config/json-file';
import { isNoteType, type NoteType } from '#src/vault/layout';

export type Proposal = { type: NoteType; title: string; body: string; project: string | null; evidence: string };

const ALLOWED: ReadonlySet<NoteType> = new Set(['rule', 'decision', 'note']);
const ARRAY_PATTERN = /\[[\s\S]*\]/;

function readText(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  return typeof value === 'string' ? value.trim() : '';
}

// Models wrap JSON in prose or code fences now and then, so the first array in the reply is taken and checked field by field.
export function parseProposals(reply: string): Proposal[] {
  const match = ARRAY_PATTERN.exec(reply);
  if (!match) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(isJsonObject).flatMap((item) => {
    const type = readText(item, 'type');
    const title = readText(item, 'title');
    const body = readText(item, 'body');
    if (!isNoteType(type) || !ALLOWED.has(type) || title.length === 0 || body.length === 0) return [];
    return [{ type, title, body, project: readText(item, 'project') || null, evidence: readText(item, 'evidence') }];
  });
}
