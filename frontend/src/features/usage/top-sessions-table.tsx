import { useTranslation } from 'react-i18next';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { UsageReport } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { formatCompact } from '@/lib/format-number';
import { formatDay, formatTime } from '@/lib/time';

export function TopSessionsTable({ sessions }: { sessions: UsageReport['topSessions'] }) {
  const { t, i18n } = useTranslation();
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[24%]')}>
            {t('usage.when')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[28%]')}>
            {t('usage.project')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[16%]')}>
            {t('usage.agent')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[12%] text-right')}>
            {t('usage.prompts')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[20%] text-right')}>
            {t('usage.tokens')}
          </th>
        </tr>
      </thead>
      <tbody>
        {sessions.map((session) => (
          <tr key={session.session}>
            <td className={cn(TABLE_CELL, 'text-muted')}>{`${formatDay(session.started, i18n.language)} ${formatTime(session.started, i18n.language)}`}</td>
            <td className={cn(TABLE_CELL, 'truncate')}>{session.project ?? t('timeline.noProject')}</td>
            <td className={TABLE_CELL}>{t(`clients.${session.client}`, session.client)}</td>
            <td className={cn(TABLE_CELL, 'text-right tabular-nums')}>{session.prompts}</td>
            <td className={cn(TABLE_CELL, 'text-right font-semibold tabular-nums')}>{formatCompact(session.tokens, i18n.language)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
