import { parseLine, readField, readNumber, readTextField, type ParsedLines } from './usage-entry';

// The session and model are announced once and apply to every later token count in the file.
export type CodexState = { session: string; cwd: string; model: string };

function handleEvent(payload: unknown, time: string, state: CodexState, parsed: ParsedLines): void {
  const kind = readTextField(payload, 'type');
  const base = { session: state.session, cwd: state.cwd, time };
  if (kind === 'user_message') parsed.prompts.push({ ...base, text: readTextField(payload, 'message') });
  const usage = readField(readField(payload, 'info'), 'last_token_usage');
  if (kind !== 'token_count' || !usage) return;
  const input = readNumber(usage, 'input_tokens');
  const cached = readNumber(usage, 'cached_input_tokens');
  parsed.entries.push({
    ...base,
    client: 'codex',
    model: state.model,
    input: Math.max(0, input - cached),
    cacheRead: cached,
    cacheWrite: readNumber(usage, 'cache_write_input_tokens'),
    output: readNumber(usage, 'output_tokens'),
  });
}

export function parseCodexLines(lines: string[], state: CodexState): ParsedLines {
  const parsed: ParsedLines = { entries: [], prompts: [] };
  for (const line of lines) {
    const record = parseLine(line);
    const payload = readField(record, 'payload');
    const type = readTextField(record, 'type');
    if (type === 'session_meta') {
      state.session = readTextField(payload, 'id') || readTextField(payload, 'session_id');
      state.cwd = readTextField(payload, 'cwd');
    }
    if (type === 'turn_context') state.model = readTextField(payload, 'model') || state.model;
    if (type === 'event_msg') handleEvent(payload, readTextField(record, 'timestamp'), state, parsed);
  }
  return parsed;
}
