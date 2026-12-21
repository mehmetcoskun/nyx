import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildPack } from '#src/bridge/build-pack';
import { listQueue } from '#src/inbox/approval-queue';
import { saveNote } from '#src/notes/save-note';
import { updateNote } from '#src/notes/update-note';
import { importNotes } from '#src/transfer/import-notes';
import { parseNoteBlocks } from '#src/transfer/note-blocks';
import { createSandbox, type Sandbox } from './sandbox';

describe('web bridge', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
    saveNote(sandbox.vault, { type: 'rule', title: 'Short answers', body: 'Four lines at most.', tags: [], project: null });
    saveNote(sandbox.vault, { type: 'decision', title: 'Stripe', body: 'Shop takes payments with Stripe.', tags: [], project: 'Shop' });
    saveNote(sandbox.vault, { type: 'decision', title: 'Comments off', body: 'Blog has no comments.', tags: [], project: 'Blog' });
    saveNote(sandbox.vault, { type: 'project', title: 'Blog', body: 'A static blog.', tags: [], project: null });
    saveNote(sandbox.vault, { type: 'project', title: 'Shop', body: 'An online shop.', tags: [], project: null });
    saveNote(sandbox.vault, { type: 'person', title: 'Ayla', body: 'Runs the [[Shop]] books.', tags: [], project: null });
    saveNote(sandbox.vault, { type: 'note', title: 'Other client', body: 'Unrelated work.', tags: [], project: null });
    const secret = saveNote(sandbox.vault, { type: 'note', title: 'Bank', body: 'IBAN details.', tags: [], project: null });
    updateNote(sandbox.vault, secret.path, { isPrivate: true });
  });
  afterEach(() => sandbox.cleanup());

  it('packs rules and project notes but never private notes or untouched templates', () => {
    const pack = buildPack(sandbox.vault, 'Shop');
    expect(pack.text).toContain('Four lines at most.');
    expect(pack.text).toContain('Stripe');
    expect(pack.text).not.toContain('Comments off');
    expect(pack.text).toContain('An online shop.');
    expect(pack.text).not.toContain('A static blog.');
    expect(pack.text).toContain('Runs the [[Shop]] books.');
    expect(pack.text).not.toContain('Unrelated work.');
    expect(buildPack(sandbox.vault, null).text).toContain('A static blog.');
    expect(pack.text).not.toContain('IBAN');
    expect(pack.text).not.toContain('## About me');
    expect(pack.text).toContain('[NYX-NOTE]');
  });

  it('brings an answer back into the approval queue', () => {
    const answer = 'Sure.\n\n[NYX-NOTE]\ntype: person\ntitle: Ayla\ntags: \n---\nAccountant, prefers email.\n[/NYX-NOTE]';
    importNotes(sandbox.vault, parseNoteBlocks(answer));
    expect(listQueue(sandbox.vault).map((item) => [item.kind, item.title])).toContainEqual(['import', 'Ayla']);
  });
});
