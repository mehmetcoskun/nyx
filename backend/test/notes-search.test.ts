import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { saveNote } from '#src/notes/save-note';
import { openIndex } from '#src/search/index-database';
import { searchNotes } from '#src/search/search-notes';
import { syncIndex } from '#src/search/sync-index';
import type { NoteType } from '#src/vault/layout';
import { createSandbox, type Sandbox } from './sandbox';

const DECISION: NoteType = 'decision';
const OPTIONS = { limit: 5, isPrivateIncluded: false };

describe('notes and search', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
  });
  afterEach(() => sandbox.cleanup());

  it('appends a dated section instead of overwriting an existing note', () => {
    const input = { type: DECISION, title: 'Dil seçimi', body: 'Python', tags: ['dil'], project: null };
    expect(saveNote(sandbox.vault, input).isNew).toBe(true);
    const second = saveNote(sandbox.vault, { ...input, body: 'TypeScript', tags: ['karar'] });
    const text = readFileSync(join(sandbox.vault, second.path), 'utf8');
    expect(second.isNew).toBe(false);
    expect(text).toContain('Python');
    expect(text).toContain('TypeScript');
    expect(text).toContain('tags: [dil, karar]');
  });

  it('finds a note by a suffixed Turkish word and hides private notes', () => {
    saveNote(sandbox.vault, { type: 'rule', title: 'Çalışma kuralı', body: 'Kısa yaz.', tags: [], project: null });
    saveNote(sandbox.vault, { type: 'note', title: 'Gizli kural', body: 'private', tags: [], project: null });
    const secret = join(sandbox.vault, 'notes/gizli-kural.md');
    const text = readFileSync(secret, 'utf8').replace('type: note', 'type: note\nprivate: true');
    writeFileSync(secret, text);
    const database = openIndex(sandbox.vault);
    syncIndex(database, sandbox.vault);
    const titles = searchNotes(database, sandbox.vault, 'kurallarımı', OPTIONS).map((hit) => hit.title);
    database.close();
    expect(titles).toContain('Çalışma kuralı');
    expect(titles).not.toContain('Gizli kural');
  });

  it('forgets notes that were deleted from disk', () => {
    const saved = saveNote(sandbox.vault, { type: 'note', title: 'Geçici', body: 'x', tags: [], project: null });
    const database = openIndex(sandbox.vault);
    syncIndex(database, sandbox.vault);
    rmSync(join(sandbox.vault, saved.path));
    expect(syncIndex(database, sandbox.vault).removed).toBe(1);
    database.close();
  });
});
