// Both agents keep working when a Stop hook blocks, and show the reason to the model as its next instruction.
export function blockOutput(reason: string): string {
  return JSON.stringify({ decision: 'block', reason });
}

// Claude Code and Codex both read extra context from this shape on SessionStart and UserPromptSubmit.
export function contextOutput(event: string, text: string): string {
  return JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext: text } });
}
