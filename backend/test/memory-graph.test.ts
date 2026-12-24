import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildGraph } from '#src/activity/memory-graph';
import { addInboxItem } from '#src/inbox/inbox-items';
import { saveNote } from '#src/notes/save-note';
import { addTask, completeTask } from '#src/tasks/tasks';
import { createSandbox, type Sandbox } from './sandbox';

describe('memory graph', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
    writeFileSync(join(sandbox.vault, 'projects', 'shop.md'), '---\ntype: project\n---\n# Shop\n\nAn online shop.\n');
  });
  afterEach(() => sandbox.cleanup());

  it('ties a note to its project and to the notes it links, once per pair', () => {
    saveNote(sandbox.vault, { type: 'decision', title: 'Payments', body: 'Stripe, see [[Refunds]] and [[Shop]].', tags: [], project: 'shop' });
    saveNote(sandbox.vault, { type: 'note', title: 'Refunds', body: 'Back to [[payments]], never [[Nowhere]].', tags: [], project: null });
    const { nodes, links } = buildGraph(sandbox.vault);
    expect(nodes.find((node) => node.id === 'decisions/payments.md')?.project).toBe('Shop');
    expect(nodes.find((node) => node.id === 'notes/refunds.md')?.project).toBeNull();
    const pairs = links.map((pair) => [...pair].sort().join(' ')).sort();
    expect(pairs).toEqual(['decisions/payments.md notes/refunds.md', 'decisions/payments.md projects/shop.md']);
  });

  it('marks drafts as waiting and finished tasks as done', () => {
    const draft = addInboxItem(sandbox.vault, {
      kind: 'rule',
      title: 'Short answers',
      body: 'Keep it short.',
      target: 'rule',
      source: 'chat',
      project: 'Shop',
    });
    completeTask(sandbox.vault, addTask(sandbox.vault, 'Ship it', 'Shop').id);
    const { nodes } = buildGraph(sandbox.vault);
    expect(nodes.find((node) => node.id === draft)).toMatchObject({ kind: 'rule', project: 'Shop', isPending: true });
    expect(nodes.find((node) => node.id === 'tasks/ship-it.md')).toMatchObject({ isPending: false, isDone: true });
  });
});
