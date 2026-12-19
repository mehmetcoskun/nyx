import { parseLine, readField, readNumber, readTextField, type ParsedLines } from './usage-entry';

// Claude Code writes one line per content block, all carrying the same usage; only the first one counts.
export type ClaudeState = { lastMessageId: string };

function isTypedPrompt(message: unknown): boolean {
  const content = readField(message, 'content');
  if (typeof content === 'string') return true;
  return Array.isArray(content) && !content.some((block) => readTextField(block, 'type') === 'tool_result');
}

function promptText(message: unknown): string {
  const content = readField(message, 'content');
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((block) => readTextField(block, 'type') === 'text')
    .map((block) => readTextField(block, 'text'))
    .join('\n');
}

export function parseClaudeLines(lines: string[], state: ClaudeState): ParsedLines {
  const parsed: ParsedLines = { entries: [], prompts: [] };
  for (const line of lines) {
    const record = parseLine(line);
    const type = readTextField(record, 'type');
    const message = readField(record, 'message');
    const base = { session: readTextField(record, 'sessionId'), cwd: readTextField(record, 'cwd'), time: readTextField(record, 'timestamp') };
    const isSidechain = readField(record, 'isSidechain') === true;
    if (type === 'user' && !isSidechain && isTypedPrompt(message)) parsed.prompts.push({ ...base, text: promptText(message) });
    const usage = readField(message, 'usage');
    const id = readTextField(message, 'id');
    if (type !== 'assistant' || !usage || id === state.lastMessageId) continue;
    state.lastMessageId = id;
    parsed.entries.push({
      ...base,
      client: 'claude',
      model: readTextField(message, 'model'),
      input: readNumber(usage, 'input_tokens'),
      cacheRead: readNumber(usage, 'cache_read_input_tokens'),
      cacheWrite: readNumber(usage, 'cache_creation_input_tokens'),
      output: readNumber(usage, 'output_tokens'),
    });
  }
  return parsed;
}
