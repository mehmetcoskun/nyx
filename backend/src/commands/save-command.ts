import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionList, optionText, parseOptions } from '#src/cli/parse-options';
import { readStdin } from '#src/cli/read-stdin';
import { checkPattern } from '#src/evidence/rule-checks';
import { t } from '#src/locales/translate';
import type { Frontmatter } from '#src/notes/frontmatter';
import { saveNote } from '#src/notes/save-note';
import { requireVault } from '#src/vault/current-vault';
import { DEFAULT_NOTE_TYPE, isNoteType } from '#src/vault/layout';

export const saveCommand: Command = {
  name: 'save',
  run: async (args) => {
    const parsed = parseOptions(args, {
      type: { type: 'string' },
      title: { type: 'string' },
      tags: { type: 'string' },
      project: { type: 'string' },
      body: { type: 'string' },
      forbid: { type: 'string' },
      'forbid-in': { type: 'string' },
    });
    const type = optionText(parsed, 'type') ?? DEFAULT_NOTE_TYPE;
    const title = optionText(parsed, 'title');
    if (!isNoteType(type)) throw new NyxError('errors.badType', { type });
    if (!title) throw new NyxError('errors.missingOption', { option: 'title' });
    const body = optionText(parsed, 'body') ?? (await readStdin());
    if (body.trim().length === 0) throw new NyxError('errors.emptyBody');
    const vault = requireVault();
    const forbid = optionText(parsed, 'forbid');
    if (forbid !== null) checkPattern(forbid);
    const extra: Frontmatter = forbid === null ? {} : { forbid, forbidIn: optionText(parsed, 'forbid-in') ?? 'any' };
    const saved = saveNote(vault, { type, title, body, tags: optionList(parsed, 'tags'), project: optionText(parsed, 'project'), extra });
    writeLine(t(saved.isNew ? 'save.created' : 'save.appended', { path: saved.path }));
  },
};
