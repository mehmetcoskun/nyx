import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { saveNote } from '#src/notes/save-note';
import { reviewNotes } from '#src/review/review-notes';
import { createSandbox, type Sandbox } from './sandbox';

describe('review', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
  });
  afterEach(() => sandbox.cleanup());

  it('finds stale decisions, duplicate titles and broken links', () => {
    writeFileSync(join(sandbox.vault, 'decisions/old.md'), '---\ntype: decision\nupdated: 2020-01-01\n---\n# Old choice\n\nWe picked MySQL back then.\n');
    saveNote(sandbox.vault, { type: 'note', title: 'Release plan', body: 'Ship on Friday, see [[Missing note]].', tags: [], project: null });
    saveNote(sandbox.vault, { type: 'note', title: 'Plan release', body: 'Ship on Monday instead.', tags: [], project: null });
    const report = reviewNotes(sandbox.vault, 30);
    expect(report.stale.map((note) => note.path)).toEqual(['decisions/old.md']);
    expect(report.duplicates).toHaveLength(1);
    expect(report.brokenLinks.map((link) => link.target)).toEqual(['Missing note']);
  });
});
