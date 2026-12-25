import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import { cn } from '@/lib/class-names';
import { formatLoad } from './format-load';
import type { MachineRow, Metric } from './machine-rows';

type ProgramPartsProps = { row: MachineRow; metric: Metric; metrics: readonly Metric[] };

export function ProgramParts({ row, metric, metrics }: ProgramPartsProps) {
  const { t, i18n } = useTranslation();
  if (row.label === 'rest') return <Message>{t('machine.restAbout')}</Message>;
  const parts = [...row.parts].sort((left, right) => (right[metric] ?? 0) - (left[metric] ?? 0));
  return (
    <table className="w-full table-fixed border-separate border-spacing-0 tabular-nums">
      <thead>
        <tr>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[40%]')}>
            {t('machine.part')}
          </th>
          {metrics.map((entry) => (
            <th key={entry} scope="col" className={cn(TABLE_HEAD, 'text-right')}>
              {t(`machine.${entry}`)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {parts.map((part) => (
          <tr key={part.name}>
            <td className={cn(TABLE_CELL, 'truncate')} title={part.name}>
              {part.name}
              {part.count > 1 ? <span className="ml-1.5 text-muted">×{part.count}</span> : null}
            </td>
            {metrics.map((entry) => {
              const value = part[entry];
              return (
                <td key={entry} className={cn(TABLE_CELL, 'text-right whitespace-nowrap', entry === metric ? 'font-semibold' : 'text-muted')}>
                  {value === null ? '–' : formatLoad(value, entry, i18n.language)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
