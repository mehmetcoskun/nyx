const ARRAY_PATTERN = /\[[\s\S]*\]/;

// Models wrap JSON in prose or code fences now and then, so the first array in the reply is taken.
export function readJsonArray(reply: string): unknown[] {
  const match = ARRAY_PATTERN.exec(reply);
  if (!match) return [];
  try {
    const parsed: unknown = JSON.parse(match[0]);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
