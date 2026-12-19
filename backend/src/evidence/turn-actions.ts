import { existsSync, readFileSync } from 'node:fs';
import { parseLine, readField, readTextField } from '#src/usage/usage-entry';

const ACTION_KINDS = ['command', 'file', 'content'] as const;
export type ActionKind = (typeof ACTION_KINDS)[number];

export function isActionKind(value: unknown): value is ActionKind {
  return ACTION_KINDS.some((kind) => kind === value);
}
export type TurnAction = { kind: ActionKind; value: string };

const FILE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit']);
const PATCH_FILE = /^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm;
const PATCH_START = '*** Begin Patch';
const INJECTED = /^\s*(<[a-z-]+>|caveat:)/i;

function claudeTool(block: unknown): TurnAction[] {
  const name = readTextField(block, 'name');
  const input = readField(block, 'input');
  if (name === 'Bash') return [{ kind: 'command', value: readTextField(input, 'command') }];
  if (!FILE_TOOLS.has(name)) return [];
  const written = [readTextField(input, 'content'), readTextField(input, 'new_string')].filter((text) => text.length > 0);
  return [
    { kind: 'file', value: readTextField(input, 'file_path') || readTextField(input, 'notebook_path') },
    ...written.map((value): TurnAction => ({ kind: 'content', value })),
  ];
}

function isClaudePrompt(record: unknown): boolean {
  if (readTextField(record, 'type') !== 'user' || readField(record, 'isSidechain') === true) return false;
  const content = readField(readField(record, 'message'), 'content');
  if (typeof content === 'string') return !INJECTED.test(content);
  return Array.isArray(content) && content.some((block) => readTextField(block, 'type') === 'text' && !INJECTED.test(readTextField(block, 'text')));
}

function claudeActions(record: unknown): TurnAction[] {
  if (readTextField(record, 'type') !== 'assistant' || readField(record, 'isSidechain') === true) return [];
  const content = readField(readField(record, 'message'), 'content');
  return Array.isArray(content) ? content.filter((block) => readTextField(block, 'type') === 'tool_use').flatMap(claudeTool) : [];
}

function commandText(value: unknown): string {
  if (Array.isArray(value)) return value.filter((part) => typeof part === 'string').join(' ');
  return typeof value === 'string' ? value : '';
}

function patchActions(patch: string): TurnAction[] {
  const files: TurnAction[] = [...patch.matchAll(PATCH_FILE)].map((match) => ({ kind: 'file', value: match[1] ?? '' }));
  return [...files, { kind: 'content', value: patch }];
}

// Codex has used shell calls with JSON arguments, local shell actions and free-form apply_patch calls; each is read the same way.
function codexActions(record: unknown): TurnAction[] {
  if (readTextField(record, 'type') !== 'response_item') return [];
  const payload = readField(record, 'payload');
  const type = readTextField(payload, 'type');
  if (type === 'local_shell_call') return [{ kind: 'command', value: commandText(readField(readField(payload, 'action'), 'command')) }];
  if (type === 'custom_tool_call') {
    const input = readTextField(payload, 'input');
    return input.includes(PATCH_START) ? patchActions(input) : [{ kind: 'command', value: input }];
  }
  if (type !== 'function_call') return [];
  const args = parseLine(readTextField(payload, 'arguments'));
  const command = commandText(readField(args, 'command')) || commandText(readField(args, 'cmd'));
  const patch = readTextField(args, 'input') || readTextField(args, 'patch');
  return [...(command ? [{ kind: 'command', value: command } satisfies TurnAction] : []), ...(patch.includes(PATCH_START) ? patchActions(patch) : [])];
}

function isCodexPrompt(record: unknown): boolean {
  const payload = readField(record, 'payload');
  return readTextField(record, 'type') === 'event_msg' && readTextField(payload, 'type') === 'user_message';
}

// Only the agent's actions since the person's last message are checked, so an old slip is not reported again.
export function readLastTurn(transcriptPath: string): TurnAction[] {
  if (!transcriptPath || !existsSync(transcriptPath)) return [];
  let actions: TurnAction[] = [];
  for (const line of readFileSync(transcriptPath, 'utf8').split('\n')) {
    const record = parseLine(line);
    if (isClaudePrompt(record) || isCodexPrompt(record)) actions = [];
    else actions.push(...claudeActions(record), ...codexActions(record));
  }
  return actions.filter((action) => action.value.length > 0);
}
