import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { Panel } from '@/components/ui/panel';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { NoteEditor } from './note-editor';
import { NotesTable } from './notes-table';
import { useNote } from './use-note';
import { useNotes } from './use-notes';

type NotesPageProps = { query: string; path: string | null };

export function NotesPage({ query, path }: NotesPageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const notes = useNotes(query);
  const note = useNote(path);
  const select = (next: string) => void navigate({ to: '/notes', search: { query, path: next } });

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-2.5 p-3.5">
      <Panel title={t('notes.title')} aside={notes.data ? String(notes.data.length) : null}>
        {notes.error ? <ErrorMessage error={notes.error} /> : null}
        {notes.data ? <NotesTable notes={notes.data} selectedPath={path} onSelect={select} /> : <SkeletonLines size="long" />}
      </Panel>
      <Panel title={note.data?.title ?? t('notes.pick')}>
        {path === null ? <Message>{t('notes.pick')}</Message> : null}
        {note.error ? <ErrorMessage error={note.error} /> : null}
        {path !== null && note.isPending ? <SkeletonLines /> : null}
        {note.data ? <NoteEditor key={note.data.path} note={note.data} /> : null}
      </Panel>
    </div>
  );
}
