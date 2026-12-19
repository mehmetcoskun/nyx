import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { NoteRow } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { formatDay } from '@/lib/time';

type NotesTableProps = { notes: NoteRow[]; selectedPath: string | null; onSelect: (path: string) => void };

export function NotesTable({ notes, selectedPath, onSelect }: NotesTableProps) {
  const { t, i18n } = useTranslation();
  if (notes.length === 0) return <Message>{t('notes.empty')}</Message>;
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[52%]')}>
            {t('notes.name')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[14%]')}>
            {t('notes.type')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[20%]')}>
            {t('notes.project')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[14%]')}>
            {t('notes.updated')}
          </th>
        </tr>
      </thead>
      <tbody>
        {notes.map((note) => (
          <tr key={note.path} onClick={() => onSelect(note.path)} className={cn('cursor-pointer hover:bg-subtle', note.path === selectedPath && 'bg-selected')}>
            <td className={cn(TABLE_CELL, 'truncate')}>
              <button type="button" onClick={() => onSelect(note.path)} className="cursor-pointer border-0 bg-transparent p-0 text-left font-medium text-ink">
                {note.title}
              </button>
              {note.isPrivate ? <span className="ml-1.5 text-[11px] text-muted">🔒</span> : null}
            </td>
            <td className={cn(TABLE_CELL, 'text-ink-soft')}>{t(`noteTypes.${note.type}`, note.type)}</td>
            <td className={cn(TABLE_CELL, 'truncate text-ink-soft')}>{note.project ?? t('notes.general')}</td>
            <td className={cn(TABLE_CELL, 'text-muted')}>{formatDay(note.updated, i18n.language)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
