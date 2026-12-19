import { basename } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { readJsonObject, writeJsonObject } from '#src/config/json-file';
import { findProject } from '#src/context/find-project';
import { addInboxItem, listInboxItems } from '#src/inbox/inbox-items';
import { getLanguage, LANGUAGE_NAMES } from '#src/locales/translate';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { chat, hasOpenRouter, modelFor } from '#src/openrouter/openrouter-client';
import { foldText } from '#src/text/fold-text';
import { statePath } from '#src/vault/layout';
import { parseProposals } from './parse-proposals';
import { readRecentPrompts, type RecentPrompt } from './recent-prompts';

export type DreamResult = { at: string; days: number; prompts: number; added: number; skipped: number };

const DEFAULT_DREAM_MODEL = 'anthropic/claude-sonnet-5.5';
const DREAM_FILE = 'dream.json';
const MAX_MATERIAL_CHARS = 200_000;
const MIN_PROMPT_CHARS = 8;
const DATE_CHARS = 10;

const INSTRUCTIONS = `You are the memory of a developer who works with coding agents. Below are the messages they typed to their agents recently, oldest first, each with its project.
Find what is worth remembering for future sessions and was not already written down:
- rule: a correction or lasting preference they stated, especially one repeated or said with emphasis.
- decision: a choice they made about a project (stack, design, scope) with its reason.
- note: a fact about their setup, people or projects that an agent would need later.
Skip one-off task instructions, anything already in the known notes, and anything you would have to guess.
Answer with a JSON array only, at most 8 items: [{"type":"rule|decision|note","title":"short title","body":"1-3 sentences, specific","project":"project name or empty for all projects","evidence":"a short quote of their own words"}]
Write title and body in LANGUAGE.`;

function projectOf(vault: string, cwd: string): string {
  return findProject(vault, cwd)?.title ?? (cwd ? basename(cwd) : '-');
}

// The newest messages are kept when there is too much, since they say most about the current work.
function material(vault: string, prompts: RecentPrompt[]): string {
  const lines: string[] = [];
  let length = 0;
  for (const prompt of [...prompts].reverse()) {
    if (prompt.text.length < MIN_PROMPT_CHARS) continue;
    const line = `[${prompt.time.slice(0, DATE_CHARS)} · ${projectOf(vault, prompt.cwd)}] ${prompt.text.replace(/\s+/g, ' ')}`;
    if (length + line.length > MAX_MATERIAL_CHARS) break;
    lines.push(line);
    length += line.length;
  }
  return lines.reverse().join('\n');
}

function knownTitles(vault: string): string[] {
  const notes = listMarkdownFiles(vault).map((path) => readNote(vault, path).title);
  const waiting = listInboxItems(vault).map((item) => item.title);
  return [...notes, ...waiting];
}

export function lastDream(vault: string): DreamResult | null {
  const stored = readJsonObject(statePath(vault, DREAM_FILE));
  const { at, days, prompts, added, skipped } = stored;
  if (typeof at !== 'string' || typeof days !== 'number' || typeof prompts !== 'number' || typeof added !== 'number' || typeof skipped !== 'number')
    return null;
  return { at, days, prompts, added, skipped };
}

export async function runDream(vault: string, days: number): Promise<DreamResult> {
  if (!hasOpenRouter()) throw new NyxError('errors.noOpenRouter');
  const prompts = readRecentPrompts(days);
  const known = knownTitles(vault);
  const text = material(vault, prompts);
  const result: DreamResult = { at: new Date().toISOString(), days, prompts: prompts.length, added: 0, skipped: 0 };
  if (text.length > 0) {
    const system = INSTRUCTIONS.replace('LANGUAGE', LANGUAGE_NAMES[getLanguage()]);
    const reply = await chat(modelFor('NYX_DREAM_MODEL', DEFAULT_DREAM_MODEL), [
      { role: 'system', content: system },
      { role: 'user', content: `Known notes:\n${known.join('\n')}\n\nMessages:\n${text}` },
    ]);
    const seen = new Set(known.map((title) => foldText(title)));
    for (const proposal of parseProposals(reply)) {
      const isNew = !seen.has(foldText(proposal.title));
      const body = proposal.evidence ? `${proposal.body}\n\n> ${proposal.evidence}` : proposal.body;
      const path = isNew
        ? addInboxItem(vault, { kind: 'dream', title: proposal.title, body, target: proposal.type, source: `dream ${days}d`, project: proposal.project })
        : null;
      if (path) result.added += 1;
      else result.skipped += 1;
      seen.add(foldText(proposal.title));
    }
  }
  writeJsonObject(statePath(vault, DREAM_FILE), { ...result });
  return result;
}
