import { DEFAULT_NOTE_TYPE, isNoteType, type NoteType } from '#src/vault/layout';

export type NoteBlock = { type: NoteType; title: string; tags: string[]; body: string };

const OPEN_TAG = '[NYX-NOTE]';
const CLOSE_TAG = '[/NYX-NOTE]';
const HEADER_END = '---';
// Web exports (Google Docs Markdown, chat copy buttons) escape brackets and underscores; they are undone before parsing.
const ESCAPES = /\\([[\]_*#-])/g;
const BLOCK_PATTERN = /\[NYX-NOTE\]([\s\S]*?)\[\/NYX-NOTE\]/g;

function parseHeader(lines: string[]): Record<string, string> {
  const header: Record<string, string> = {};
  for (const line of lines) {
    const separator = line.indexOf(':');
    if (separator > 0) header[line.slice(0, separator).trim().toLowerCase()] = line.slice(separator + 1).trim();
  }
  return header;
}

function parseBlock(content: string): NoteBlock | null {
  const lines = content.trim().split(/\r?\n/);
  const end = lines.findIndex((line) => line.trim() === HEADER_END);
  if (end === -1) return null;
  const header = parseHeader(lines.slice(0, end));
  const title = header['title'];
  const body = lines
    .slice(end + 1)
    .join('\n')
    .trim();
  if (!title || body.length === 0) return null;
  const tags = (header['tags'] ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
  return { type: isNoteType(header['type']) ? header['type'] : DEFAULT_NOTE_TYPE, title, tags, body };
}

export function parseNoteBlocks(text: string): NoteBlock[] {
  const unescaped = text.replace(ESCAPES, '$1');
  return [...unescaped.matchAll(BLOCK_PATTERN)].map((match) => parseBlock(match[1] ?? '')).filter((block) => block !== null);
}

export function formatNoteBlock(block: NoteBlock): string {
  return [OPEN_TAG, `type: ${block.type}`, `title: ${block.title}`, `tags: ${block.tags.join(', ')}`, HEADER_END, block.body.trim(), CLOSE_TAG].join('\n');
}
