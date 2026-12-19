import { useTranslation } from 'react-i18next';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { UsageReport } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { formatCompact } from '@/lib/format-number';

const NUMBER_HEAD = cn(TABLE_HEAD, 'text-right');
const NUMBER_CELL = cn(TABLE_CELL, 'text-right tabular-nums');

export function ProjectUsageTable({ projects }: { projects: UsageReport['projects'] }) {
  const { t, i18n } = useTranslation();
  const compact = (value: number) => formatCompact(value, i18n.language);
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[24%]')}>
            {t('usage.project')}
          </th>
          <th scope="col" className={cn(NUMBER_HEAD, 'w-[12%]')}>
            {t('usage.sessions')}
          </th>
          <th scope="col" className={cn(NUMBER_HEAD, 'w-[16%]')}>
            {t('usage.newInput')}
          </th>
          <th scope="col" className={cn(NUMBER_HEAD, 'w-[16%]')}>
            {t('usage.fromCache')}
          </th>
          <th scope="col" className={cn(NUMBER_HEAD, 'w-[14%]')}>
            {t('usage.output')}
          </th>
          <th scope="col" className={cn(NUMBER_HEAD, 'w-[18%]')}>
            {t('usage.total')}
          </th>
        </tr>
      </thead>
      <tbody>
        {projects.map((project) => (
          <tr key={project.name ?? ''}>
            <td className={cn(TABLE_CELL, 'truncate font-medium')}>{project.name ?? t('timeline.noProject')}</td>
            <td className={NUMBER_CELL}>{project.sessions}</td>
            <td className={NUMBER_CELL}>{compact(project.input + project.cacheWrite)}</td>
            <td className={cn(NUMBER_CELL, 'text-muted')}>{compact(project.cacheRead)}</td>
            <td className={NUMBER_CELL}>{compact(project.output)}</td>
            <td className={cn(NUMBER_CELL, 'font-semibold')}>{compact(project.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
