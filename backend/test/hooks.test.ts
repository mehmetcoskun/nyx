import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hasCorrectionCue } from '#src/context/correction-cues';
import { handleHook } from '#src/hooks/handle-hook';
import { parseHookInput } from '#src/hooks/hook-input';
import { saveNote } from '#src/notes/save-note';
import { addTask } from '#src/tasks/tasks';
import { createSandbox, type Sandbox } from './sandbox';

const NOW = '2026-12-19T10:00:00.000Z';

function send(sandbox: Sandbox, event: object): string {
  return handleHook({ vault: sandbox.vault, client: 'claude', input: parseHookInput(JSON.stringify(event)), now: NOW });
}

function contextOf(output: string): string {
  const parsed: { hookSpecificOutput: { additionalContext: string } } = JSON.parse(output);
  return parsed.hookSpecificOutput.additionalContext;
}

describe('hooks', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
  });
  afterEach(() => sandbox.cleanup());

  it('opens a session with rules, the matching project and its open tasks', () => {
    const work = join(sandbox.vault, '..', 'work', 'shop');
    mkdirSync(work, { recursive: true });
    writeFileSync(join(sandbox.vault, 'projects/shop.md'), '# Shop\n\nOnline store.\n');
    saveNote(sandbox.vault, { type: 'rule', title: 'Short answers', body: 'Keep it short.', tags: [], project: null });
    addTask(sandbox.vault, 'Finish checkout', 'Shop');
    addTask(sandbox.vault, 'Other work', 'Blog');
    const context = contextOf(send(sandbox, { hook_event_name: 'SessionStart', session_id: 's1', cwd: work }));
    expect(context).toContain('Keep it short.');
    expect(context).toContain('## Current project: Shop');
    expect(context).toContain('Finish checkout');
    expect(context).not.toContain('Other work');
  });

  it('matches a claimed folder and what is inside it, not a sibling with a longer name', () => {
    const work = join(sandbox.vault, '..', 'work');
    writeFileSync(join(sandbox.vault, 'projects/store.md'), `---\ndir: ${join(work, 'shop')}\n---\n# Store\n\nOnline store.\n`);
    const open = (cwd: string) => contextOf(send(sandbox, { hook_event_name: 'SessionStart', session_id: 's3', cwd }));
    expect(open(join(work, 'shop'))).toContain('## Current project: Store');
    expect(open(join(work, 'shop', 'src'))).toContain('## Current project: Store');
    expect(open(join(work, 'shop-old'))).not.toContain('## Current project');
  });

  it('sends a related note once per session', () => {
    saveNote(sandbox.vault, { type: 'decision', title: 'Payment provider', body: 'We use Stripe.', tags: [], project: null });
    const prompt = { hook_event_name: 'UserPromptSubmit', session_id: 's2', prompt: 'which payment provider?' };
    expect(contextOf(send(sandbox, prompt))).toContain('We use Stripe.');
    expect(send(sandbox, prompt)).toBe('');
  });

  it('stays silent for events it does not handle', () => {
    expect(send(sandbox, { hook_event_name: 'Notification', session_id: 's3' })).toBe('');
  });
});

describe('correction cues', () => {
  it('notices corrections and lasting preferences', () => {
    expect(hasCorrectionCue('Hayır, öyle değil')).toBe(true);
    expect(hasCorrectionCue('bundan sonra kısa yaz')).toBe(true);
    expect(hasCorrectionCue('From now on use tabs')).toBe(true);
    expect(hasCorrectionCue('kampanya ekranını yap')).toBe(false);
  });
});
