import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { Capture } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { formatMoment } from '@/lib/time';
import { CaptureStatusChip } from './capture-status-chip';

type CapturesTableProps = { captures: Capture[]; selectedId: string | null; onSelect: (id: string) => void };

export function CapturesTable({ captures, selectedId, onSelect }: CapturesTableProps) {
  const { t, i18n } = useTranslation();
  if (captures.length === 0) return <Message>{t('capture.empty')}</Message>;
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[13%]')}>
            {t('capture.type')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[45%]')}>
            {t('capture.titleColumn')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[15%]')}>
            {t('capture.project')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[15%]')}>
            {t('capture.statusColumn')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[12%]')}>
            {t('capture.when')}
          </th>
        </tr>
      </thead>
      <tbody>
        {captures.map((capture) => (
          <tr
            key={capture.id}
            onClick={() => onSelect(capture.id)}
            className={cn('cursor-pointer hover:bg-subtle', capture.id === selectedId && 'bg-selected')}
          >
            <td className={cn(TABLE_CELL, 'text-[11px] font-semibold text-ink-soft')}>{t(`capture.types.${capture.type}`)}</td>
            <td className={cn(TABLE_CELL, 'truncate')}>
              <div className="truncate font-medium">{capture.title}</div>
              <div className="truncate text-[11px] text-muted">{capture.url ?? capture.file ?? t('capture.typed')}</div>
            </td>
            <td className={cn(TABLE_CELL, 'truncate text-ink-soft')}>{capture.project ?? '—'}</td>
            <td className={TABLE_CELL}>
              <CaptureStatusChip status={capture.status} />
            </td>
            <td className={cn(TABLE_CELL, 'whitespace-nowrap text-muted')}>{formatMoment(capture.captured, i18n.language)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
