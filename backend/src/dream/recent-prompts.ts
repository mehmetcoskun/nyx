import { readFileSync, statSync } from 'node:fs';
import { DAY_MS } from '#src/text/dates';
import { findLogFiles } from '#src/usage/agent-logs';
import { parseClaudeLines } from '#src/usage/claude-log';
import { parseCodexLines } from '#src/usage/codex-log';

export type RecentPrompt = { client: string; cwd: string; time: string; text: string };

const MAX_PROMPT_CHARS = 1500;
// Text the agent tools put into the user's turn themselves: slash commands, reminders, pasted command output.
const INJECTED = /^\s*(<[a-z-]+>|caveat:|\[request interrupted)/i;

function isOwnWords(text: string): boolean {
  return text.trim().length > 0 && !INJECTED.test(text);
}

// Only files touched in the window are opened, so a long history does not slow the dream down.
export function readRecentPrompts(days: number, now = Date.now()): RecentPrompt[] {
  const since = now - days * DAY_MS;
  const prompts: RecentPrompt[] = [];
  for (const file of findLogFiles()) {
    if (file.path.includes('/subagents/') || statSync(file.path).mtimeMs < since) continue;
    const lines = readFileSync(file.path, 'utf8').split('\n');
    const parsed = file.client === 'claude' ? parseClaudeLines(lines, { lastMessageId: '' }) : parseCodexLines(lines, { session: '', cwd: '', model: '' });
    for (const prompt of parsed.prompts) {
      if (Date.parse(prompt.time) < since || !isOwnWords(prompt.text)) continue;
      prompts.push({ client: file.client, cwd: prompt.cwd, time: prompt.time, text: prompt.text.trim().slice(0, MAX_PROMPT_CHARS) });
    }
  }
  return prompts.sort((left, right) => left.time.localeCompare(right.time));
}
