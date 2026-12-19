import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { parseMarkdown, readText } from '#src/notes/frontmatter';
import { listMarkdownFiles } from '#src/notes/note-files';
import { NOTE_FOLDERS } from '#src/vault/layout';
import { isActionKind, type ActionKind, type TurnAction } from './turn-actions';

export type RuleCheck = { path: string; title: string; pattern: RegExp; scope: ActionKind | 'any'; project: string | null };
export type Violation = { rule: string; path: string; scope: string; evidence: string };

const HEADING = /^\s*#\s+(.+)$/m;
const EVIDENCE_CHARS = 160;

// A pattern that does not compile would silently check nothing, so it is refused when saved.
export function checkPattern(pattern: string): void {
  try {
    new RegExp(pattern, 'i');
  } catch {
    throw new NyxError('errors.badPattern', { pattern });
  }
}

function readScope(value: string | null): ActionKind | 'any' {
  return isActionKind(value) ? value : 'any';
}

// A rule opts in with `forbid:` (a regular expression) and optionally `forbidIn: command|file|content`.
export function listRuleChecks(vault: string): RuleCheck[] {
  return listMarkdownFiles(vault)
    .filter((path) => path.startsWith(`${NOTE_FOLDERS.rule}/`))
    .flatMap((path) => {
      const { data, body } = parseMarkdown(readFileSync(join(vault, path), 'utf8'));
      const forbid = readText(data, 'forbid');
      if (!forbid) return [];
      let pattern: RegExp;
      try {
        pattern = new RegExp(forbid, 'i');
      } catch {
        return [];
      }
      const title = HEADING.exec(body)?.[1]?.trim() ?? path;
      return [{ path, title, pattern, scope: readScope(readText(data, 'forbidIn')), project: readText(data, 'project') }];
    });
}

function snippet(value: string, index: number): string {
  const start = Math.max(0, index - EVIDENCE_CHARS / 2);
  return value
    .slice(start, start + EVIDENCE_CHARS)
    .replace(/\s+/g, ' ')
    .trim();
}

export function findViolations(actions: TurnAction[], checks: RuleCheck[], project: string | null): Violation[] {
  return checks
    .filter((check) => check.project === null || check.project === project)
    .flatMap((check) => {
      const hit = actions.find((action) => (check.scope === 'any' || check.scope === action.kind) && check.pattern.test(action.value));
      if (!hit) return [];
      const index = hit.value.search(check.pattern);
      return [{ rule: check.title, path: check.path, scope: hit.kind, evidence: snippet(hit.value, index) }];
    });
}
