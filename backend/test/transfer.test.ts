import { describe, expect, it } from 'vitest';
import { formatNoteBlock, parseNoteBlocks } from '#src/transfer/note-blocks';

describe('note blocks', () => {
  it('reads blocks, undoes web escapes and skips broken ones', () => {
    const text = [
      'Here you go:',
      '\\[NYX-NOTE\\]\ntype: person\ntitle: Ada\ntags: work, team\n---\nAccountant.\n\\[/NYX-NOTE\\]',
      '[NYX-NOTE]\ntype: unknown\ntitle: Plain\n---\nText.\n[/NYX-NOTE]',
      '[NYX-NOTE]\ntitle: No body\n[/NYX-NOTE]',
    ].join('\n');
    expect(parseNoteBlocks(text)).toEqual([
      { type: 'person', title: 'Ada', tags: ['work', 'team'], body: 'Accountant.' },
      { type: 'note', title: 'Plain', tags: [], body: 'Text.' },
    ]);
  });

  it('reads back what it writes', () => {
    const block = { type: 'rule' as const, title: 'Short', tags: ['style'], body: 'Keep it short.' };
    expect(parseNoteBlocks(formatNoteBlock(block))).toEqual([block]);
  });
});
