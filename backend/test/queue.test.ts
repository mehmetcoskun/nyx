import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildOverview } from '#src/activity/overview';
import { handleHook } from '#src/hooks/handle-hook';
import { parseHookInput } from '#src/hooks/hook-input';
import { approveItem, dismissItem, listQueue } from '#src/inbox/approval-queue';
import { addInboxItem } from '#src/inbox/inbox-items';
import { undoDecision } from '#src/inbox/last-decision';
import { saveNote } from '#src/notes/save-note';
import { createSandbox, type Sandbox } from './sandbox';

// The overview only shows recent sessions, so the test runs at the real time.
const NOW = new Date().toISOString();

function prompt(sandbox: Sandbox, text: string): void {
  const event = { hook_event_name: 'UserPromptSubmit', session_id: 'q1', cwd: sandbox.vault, prompt: text };
  handleHook({ vault: sandbox.vault, client: 'claude', input: parseHookInput(JSON.stringify(event)), now: NOW });
}

describe('approval queue', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
  });
  afterEach(() => sandbox.cleanup());

  it('keeps a correction as a draft rule once and saves it on approval', () => {
    prompt(sandbox, 'From now on always answer in Turkish');
    prompt(sandbox, 'From now on always answer in Turkish');
    const queue = listQueue(sandbox.vault);
    expect(queue).toHaveLength(1);
    expect(queue[0]?.kind).toBe('rule');
    const path = approveItem(sandbox.vault, queue[0]?.id ?? '', { title: 'Turkish answers', body: 'Always answer in Turkish.' });
    expect(path).toBe('rules/turkish-answers.md');
    expect(readFileSync(join(sandbox.vault, path), 'utf8')).toContain('Always answer in Turkish.');
    expect(listQueue(sandbox.vault)).toHaveLength(0);
  });

  it('lists imported and stale notes and clears them', () => {
    saveNote(sandbox.vault, { type: 'person', title: 'Ayla', body: 'Accountant.', tags: ['imported'], project: null });
    writeFileSync(join(sandbox.vault, 'decisions/old.md'), '---\ntype: decision\nupdated: 2020-01-01\n---\n# Old choice\n\nStill true?\n');
    const kinds = listQueue(sandbox.vault).map((item) => item.kind);
    expect(kinds).toEqual(['import', 'stale']);
    approveItem(sandbox.vault, 'people/ayla.md', { title: 'Ayla', body: 'Accountant, since 2024.' });
    dismissItem(sandbox.vault, 'decisions/old.md');
    expect(listQueue(sandbox.vault)).toHaveLength(0);
    expect(readFileSync(join(sandbox.vault, 'people/ayla.md'), 'utf8')).not.toContain('imported');
    expect(existsSync(join(sandbox.vault, 'decisions/old.md'))).toBe(false);
  });

  it('undoes an approval that made a note and one that changed a note', () => {
    const draft = { kind: 'rule', title: 'Short answers', body: 'Keep it short.', target: 'rule', source: 'chat', project: null } as const;
    const id = addInboxItem(sandbox.vault, draft) ?? '';
    const path = approveItem(sandbox.vault, id, { title: 'Short answers', body: 'Keep it short.' });
    expect(undoDecision(sandbox.vault).id).toBe(id);
    expect(existsSync(join(sandbox.vault, path))).toBe(false);
    expect(listQueue(sandbox.vault).map((item) => item.id)).toEqual([id]);
    dismissItem(sandbox.vault, id);

    const note = saveNote(sandbox.vault, { type: 'person', title: 'Ayla', body: 'Accountant.', tags: ['imported'], project: null }).path;
    const before = readFileSync(join(sandbox.vault, note), 'utf8');
    approveItem(sandbox.vault, note, { title: 'Ayla', body: 'Changed.' });
    undoDecision(sandbox.vault);
    expect(readFileSync(join(sandbox.vault, note), 'utf8')).toBe(before);
  });

  it('brings a dismissed note back once, and leaves a note edited since then alone', () => {
    const note = saveNote(sandbox.vault, { type: 'person', title: 'Ayla', body: 'Accountant.', tags: ['imported'], project: null }).path;
    dismissItem(sandbox.vault, note);
    undoDecision(sandbox.vault);
    expect(existsSync(join(sandbox.vault, note))).toBe(true);
    expect(() => undoDecision(sandbox.vault)).toThrow();

    approveItem(sandbox.vault, note, { title: 'Ayla', body: 'Accountant.' });
    writeFileSync(join(sandbox.vault, note), '# Ayla\n\nWritten later.\n');
    expect(() => undoDecision(sandbox.vault)).toThrow();
    expect(readFileSync(join(sandbox.vault, note), 'utf8')).toContain('Written later.');
  });

  it('refuses ids the queue does not list', () => {
    expect(() => dismissItem(sandbox.vault, 'me.md')).toThrow();
  });

  it('records what the last message sent to the agent', () => {
    saveNote(sandbox.vault, { type: 'decision', title: 'Payment provider', body: 'We use Stripe.', tags: [], project: null });
    prompt(sandbox, 'which payment provider?');
    prompt(sandbox, 'payment provider again');
    const overview = buildOverview(sandbox.vault);
    expect(overview.lastDelivery?.notes).toHaveLength(0);
    expect(overview.lastDelivery?.skipped[0]?.title).toBe('Payment provider');
    expect(overview.recentSessions[0]?.delivered).toBe(1);
  });
});
