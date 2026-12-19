// Claude Code drops hook context past 10,000 characters, so every block Nyx sends stays under it.
export const MAX_CONTEXT_CHARS = 9000;
const ELLIPSIS = '…';
const SEPARATOR = '\n\n';

export function clip(text: string, limit: number): string {
  const trimmed = text.trim();
  return trimmed.length <= limit ? trimmed : `${trimmed.slice(0, limit - ELLIPSIS.length).trimEnd()}${ELLIPSIS}`;
}

export function joinWithinBudget(sections: string[], limit: number): string {
  const kept: string[] = [];
  let used = 0;
  for (const section of sections) {
    if (section.length === 0) continue;
    const room = limit - used;
    if (room <= 0) break;
    const piece = clip(section, room);
    kept.push(piece);
    used += piece.length + SEPARATOR.length;
  }
  return kept.join(SEPARATOR);
}

// Every section already carries its own heading, so the note's first-line title would only repeat it.
export function withoutTitle(body: string): string {
  return body.replace(/^\s*#\s+.*\n?/, '').trim();
}
