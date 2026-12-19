import { buildPromptContext } from '#src/context/prompt-context';
import { buildSessionContext } from '#src/context/session-context';
import { openIndex } from '#src/search/index-database';
import { syncIndex } from '#src/search/sync-index';
import type { HookInput } from './hook-input';
import { contextOutput } from './hook-output';
import { closeSession, readSession, writeSession } from './session-state';

export type HookRequest = { vault: string; client: string; input: HookInput; now: string };

function sessionStart({ vault, client, input, now }: HookRequest): string {
  const state = readSession(vault, input.sessionId, { client, cwd: input.cwd, started: now });
  writeSession(vault, input.sessionId, { ...state, delivered: [] });
  return contextOutput(input.event, buildSessionContext(vault, input.cwd));
}

function promptSubmit({ vault, client, input, now }: HookRequest): string {
  const state = readSession(vault, input.sessionId, { client, cwd: input.cwd, started: now });
  const database = openIndex(vault);
  syncIndex(database, vault);
  const context = buildPromptContext(database, vault, input.prompt, state.delivered);
  database.close();
  writeSession(vault, input.sessionId, { ...state, prompts: state.prompts + 1, delivered: [...state.delivered, ...context.delivered] });
  return context.text.length > 0 ? contextOutput(input.event, context.text) : '';
}

function sessionEnd({ vault, client, input, now }: HookRequest): string {
  closeSession(vault, input.sessionId, readSession(vault, input.sessionId, { client, cwd: input.cwd, started: now }), now);
  return '';
}

const HANDLERS: Record<string, (request: HookRequest) => string> = {
  SessionStart: sessionStart,
  UserPromptSubmit: promptSubmit,
  SessionEnd: sessionEnd,
};

export function handleHook(request: HookRequest): string {
  const handler = HANDLERS[request.input.event];
  return handler ? handler(request) : '';
}
