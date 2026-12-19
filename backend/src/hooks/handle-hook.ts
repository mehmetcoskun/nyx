import { recordDelivery } from '#src/activity/last-delivery';
import { clip } from '#src/context/context-budget';
import { findProject } from '#src/context/find-project';
import { buildPromptContext } from '#src/context/prompt-context';
import { buildSessionContext } from '#src/context/session-context';
import { recordViolations } from '#src/evidence/evidence-log';
import { findViolations, listRuleChecks } from '#src/evidence/rule-checks';
import { readLastTurn } from '#src/evidence/turn-actions';
import { addInboxItem } from '#src/inbox/inbox-items';
import { t } from '#src/locales/translate';
import { openIndex } from '#src/search/index-database';
import { syncIndex } from '#src/search/sync-index';
import type { HookInput } from './hook-input';
import { blockOutput, contextOutput } from './hook-output';
import { closeSession, readSession, writeSession, type SessionState } from './session-state';

export type HookRequest = { vault: string; client: string; input: HookInput; now: string };

// Long enough to read as a title in the approval queue; the whole message stays in the draft body.
const CANDIDATE_TITLE_LENGTH = 60;

function currentSession({ vault, client, input, now }: HookRequest): SessionState {
  const project = findProject(vault, input.cwd)?.title ?? null;
  return readSession(vault, input.sessionId, { client, cwd: input.cwd, project, started: now });
}

function sessionStart(request: HookRequest): string {
  const { vault, input } = request;
  writeSession(vault, input.sessionId, { ...currentSession(request), delivered: [] });
  return contextOutput(input.event, buildSessionContext(vault, input.cwd));
}

// A correction is kept as a draft rule, so it is not lost when the agent forgets to save it.
function keepCandidate(vault: string, state: SessionState, prompt: string): void {
  const title = clip(prompt.split('\n')[0] ?? prompt, CANDIDATE_TITLE_LENGTH);
  addInboxItem(vault, { kind: 'rule', title, body: prompt, target: 'rule', source: state.client, project: state.project });
}

function promptSubmit(request: HookRequest): string {
  const { vault, client, input, now } = request;
  const state = currentSession(request);
  const database = openIndex(vault);
  syncIndex(database, vault);
  const context = buildPromptContext(database, vault, input.prompt, state.delivered);
  database.close();
  writeSession(vault, input.sessionId, { ...state, prompts: state.prompts + 1, delivered: [...state.delivered, ...context.delivered] });
  recordDelivery(vault, { at: now, client, project: state.project, prompt: input.prompt, hits: context.hits, skipped: context.skipped });
  if (context.hasCorrection) keepCandidate(vault, state, input.prompt);
  return context.text.length > 0 ? contextOutput(input.event, context.text) : '';
}

// A second stop in the same turn is let through, so a rule the agent cannot satisfy never traps it in a loop.
function turnStop(request: HookRequest): string {
  const { vault, client, input, now } = request;
  if (input.isStopRetry) return '';
  const project = findProject(vault, input.cwd)?.title ?? null;
  const violations = findViolations(readLastTurn(input.transcriptPath), listRuleChecks(vault), project);
  if (violations.length === 0) return '';
  recordViolations(
    vault,
    violations.map((violation) => ({ ...violation, at: now, client, project })),
  );
  const lines = violations.map((violation) => t('evidence.line', { rule: violation.rule, evidence: violation.evidence }));
  return blockOutput(`${t('evidence.blocked')}\n${lines.join('\n')}`);
}

function sessionEnd(request: HookRequest): string {
  closeSession(request.vault, request.input.sessionId, currentSession(request), request.now);
  return '';
}

const HANDLERS: Record<string, (request: HookRequest) => string> = {
  SessionStart: sessionStart,
  UserPromptSubmit: promptSubmit,
  Stop: turnStop,
  SessionEnd: sessionEnd,
};

export function handleHook(request: HookRequest): string {
  const handler = HANDLERS[request.input.event];
  return handler ? handler(request) : '';
}
