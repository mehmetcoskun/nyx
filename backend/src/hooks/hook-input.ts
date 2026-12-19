import { isJsonObject, readString, type JsonObject } from '#src/config/json-file';

export type HookInput = {
  event: string;
  sessionId: string;
  cwd: string;
  prompt: string;
  toolName: string;
  toolInput: JsonObject;
  transcriptPath: string;
  isStopRetry: boolean;
};

const UNKNOWN_SESSION = 'unknown';

// Claude Code and Codex send the same snake_case fields; anything missing falls back to an empty value.
export function parseHookInput(raw: string): HookInput {
  const parsed: unknown = raw.trim().length > 0 ? JSON.parse(raw) : {};
  const source = isJsonObject(parsed) ? parsed : {};
  const toolInput = source['tool_input'];
  return {
    event: readString(source, 'hook_event_name') ?? '',
    sessionId: readString(source, 'session_id') ?? UNKNOWN_SESSION,
    cwd: readString(source, 'cwd') ?? process.cwd(),
    prompt: readString(source, 'prompt') ?? '',
    toolName: readString(source, 'tool_name') ?? '',
    toolInput: isJsonObject(toolInput) ? toolInput : {},
    transcriptPath: readString(source, 'transcript_path') ?? '',
    isStopRetry: source['stop_hook_active'] === true,
  };
}
