const LINK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const URL_PATTERN = /https?:\/\/([^\s/)]+)[^\s)]*/g;
const MARKS = /\*\*|`/g;
const BULLET = /^\s*[-*]\s+/gm;
const HEADING = /^#+\s+/gm;

// Notes are Markdown; read at a large size, its marks and long addresses only get in the way.
export function toPlainText(markdown: string): string {
  return markdown
    .replace(LINK, (_, name: string, label?: string) => label ?? name)
    .replace(URL_PATTERN, '$1')
    .replace(MARKS, '')
    .replace(HEADING, '')
    .replace(BULLET, '')
    .trim();
}
