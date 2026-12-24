import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { FIELD } from '@/components/ui/styles';
import { TypeTag } from '@/components/ui/type-tag';
import type { NoteDetail } from '@/lib/api-types';
import { RuleCheckFields } from './rule-check-fields';
import { useDeleteNote } from './use-delete-note';
import { useSaveNote } from './use-save-note';

// Mounted again for every note (keyed by path), so the fields always start from what is on disk.
export function NoteEditor({ note }: { note: NoteDetail }) {
  const { t } = useTranslation();
  const save = useSaveNote();
  const remove = useDeleteNote();
  const [title, setTitle] = useState(note.title);
  const [body, setBody] = useState(note.body);
  const [isPrivate, setIsPrivate] = useState(note.isPrivate);
  const [check, setCheck] = useState({ forbid: note.forbid, forbidIn: note.forbidIn });
  const isRule = note.type === 'rule';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate({ path: note.path, title, body, isPrivate, ...(isRule ? check : {}) });
  };

  return (
    <form onSubmit={submit} className="flex h-full flex-col gap-2.5 p-3.5">
      <div className="flex items-center gap-2 text-[13px] text-muted">
        <TypeTag type={note.type} />
        <span className="truncate">{note.project ?? t('notes.general')}</span>
      </div>
      <input value={title} onChange={(event) => setTitle(event.target.value)} aria-label={t('editor.title')} className={`${FIELD} text-base font-semibold`} />
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        aria-label={t('editor.body')}
        className={`${FIELD} min-h-0 flex-1 resize-none leading-relaxed`}
      />
      {isRule ? <RuleCheckFields forbid={check.forbid} forbidIn={check.forbidIn} onChange={(forbid, forbidIn) => setCheck({ forbid, forbidIn })} /> : null}
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} className="size-4 accent-ink" />
        {t('notes.private')}
      </label>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={save.isPending}>
          {t('notes.save')}
        </Button>
        {save.isSuccess ? <span className="text-[13px] text-ok">{t('notes.saved')}</span> : null}
        {save.error ? <span className="text-[13px] text-fail">{save.error.message}</span> : null}
        {remove.error ? <span className="text-[13px] text-fail">{remove.error.message}</span> : null}
        <span className="ml-auto truncate font-mono text-xs text-muted">{note.path}</span>
        <ConfirmButton label={t('notes.delete')} isBusy={remove.isPending} onConfirm={() => remove.mutate(note.path)} />
      </div>
    </form>
  );
}
