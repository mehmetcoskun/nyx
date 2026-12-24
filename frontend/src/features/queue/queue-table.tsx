import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Message } from '@/components/ui/message';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { QueueItem } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { KEPT_NOTE_KINDS } from './kept-note-kinds';
import { KindChip } from './kind-chip';

type QueueTableProps = {
  items: QueueItem[];
  selectedId: string | null;
  isBusy: boolean;
  onSelect: (item: QueueItem) => void;
  onApprove: (item: QueueItem) => void;
  onDismiss: (item: QueueItem) => void;
};

export function QueueTable({ items, selectedId, isBusy, onSelect, onApprove, onDismiss }: QueueTableProps) {
  const { t } = useTranslation();
  if (items.length === 0) return <Message>{t('queue.empty')}</Message>;
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[112px]')}>
            {t('queue.kind')}
          </th>
          <th scope="col" className={TABLE_HEAD}>
            {t('queue.what')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[22%]')}>
            {t('queue.source')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[218px]')}>
            {t('queue.action')}
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <tr key={item.id} className={cn(isSelected && 'bg-selected')}>
              <td className={TABLE_CELL}>
                <KindChip kind={item.kind} />
              </td>
              <td className={cn(TABLE_CELL, 'truncate')}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  title={item.title}
                  className="cursor-pointer truncate border-0 bg-transparent p-0 text-left font-medium text-ink"
                >
                  {item.title}
                </button>
              </td>
              <td className={cn(TABLE_CELL, 'truncate text-[13px] text-muted')}>{[item.source, item.project].filter(Boolean).join(' · ')}</td>
              <td className={TABLE_CELL}>
                <span className="flex gap-1.5 whitespace-nowrap">
                  <Button disabled={isBusy} onClick={() => onApprove(item)}>
                    {t(`queue.approve.${item.kind}`)}
                  </Button>
                  <Button variant="secondary" disabled={isBusy} onClick={() => onDismiss(item)}>
                    {t(KEPT_NOTE_KINDS.has(item.kind) ? 'queue.remove' : 'queue.dismiss')}
                  </Button>
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
