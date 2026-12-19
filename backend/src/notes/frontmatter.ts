type FrontmatterValue = string | string[];
export type Frontmatter = Record<string, FrontmatterValue>;
export type ParsedMarkdown = { data: Frontmatter; body: string };

const FENCE = '---';
const LIST_PATTERN = /^\[(.*)\]$/;
const QUOTED_PATTERN = /^(["'])(.*)\1$/;

function unquote(value: string): string {
  return value.trim().replace(QUOTED_PATTERN, '$2');
}

function parseValue(raw: string): FrontmatterValue {
  const list = LIST_PATTERN.exec(raw.trim());
  if (!list) return unquote(raw);
  return (list[1] ?? '')
    .split(',')
    .map(unquote)
    .filter((item) => item.length > 0);
}

// Notes only carry flat keys with text or inline lists, so a full YAML parser would be dead weight.
export function parseMarkdown(text: string): ParsedMarkdown {
  const lines = text.split(/\r?\n/);
  if (lines[0]?.trim() !== FENCE) return { data: {}, body: text };
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === FENCE);
  if (end === -1) return { data: {}, body: text };
  const data: Frontmatter = {};
  for (const line of lines.slice(1, end)) {
    const separator = line.indexOf(':');
    if (separator > 0) data[line.slice(0, separator).trim()] = parseValue(line.slice(separator + 1));
  }
  return { data, body: lines.slice(end + 1).join('\n') };
}

function formatValue(value: FrontmatterValue): string {
  return Array.isArray(value) ? `[${value.join(', ')}]` : value;
}

export function formatMarkdown(data: Frontmatter, body: string): string {
  const entries = Object.entries(data).filter(([, value]) => value.length > 0);
  if (entries.length === 0) return body;
  const header = entries.map(([key, value]) => `${key}: ${formatValue(value)}`);
  return [FENCE, ...header, FENCE, body].join('\n');
}

export function readText(data: Frontmatter, key: string): string | null {
  const value = data[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function readList(data: Frontmatter, key: string): string[] {
  const value = data[key];
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}
