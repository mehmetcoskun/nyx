// Claude Code and Codex both read extra context from this shape on SessionStart and UserPromptSubmit.
export function contextOutput(event: string, text: string): string {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } });
}
