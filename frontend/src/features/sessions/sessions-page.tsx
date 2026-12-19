import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { Panel } from '@/components/ui/panel';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { SessionRecord } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { formatDay, formatTime } from '@/lib/time';
import { useSessions } from './use-sessions';

const MINUTE_MS = 60_000;

function minutesOf(session: SessionRecord): number | null {
  return session.ended ? Math.round((Date.parse(session.ended) - Date.parse(session.started)) / MINUTE_MS) : null;
}

export function SessionsPage() {
  const { t, i18n } = useTranslation();
  const sessions = useSessions();
  const columns = ['sessions.started', 'sessions.client', 'sessions.project', 'sessions.duration', 'sessions.prompts', 'sessions.delivered'] as const;
  return (
    <div className="flex min-h-0 flex-1 flex-col p-3.5">
      <Panel title={t('sessions.title')} aside={sessions.data ? String(sessions.data.length) : null} className="flex-1">
        {sessions.error ? <ErrorMessage error={sessions.error} /> : null}
        {!sessions.data && !sessions.error ? <SkeletonLines size="long" /> : null}
        {sessions.data?.length === 0 ? <Message>{t('sessions.empty')}</Message> : null}
        {sessions.data && sessions.data.length > 0 ? (
          <table className="w-full border-separate border-spacing-0">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col" className={cn(TABLE_HEAD, 'w-1/6')}>
                    {t(column)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessions.data.map((session) => {
                const minutes = minutesOf(session);
                return (
                  <tr key={`${session.id}-${session.started}`}>
                    <td className={TABLE_CELL}>{`${formatDay(session.started, i18n.language)} ${formatTime(session.started, i18n.language)}`}</td>
                    <td className={TABLE_CELL}>
                      <span className="flex items-center gap-1.5">
                        <span className={cn('size-2 rounded-full', session.client === 'codex' ? 'bg-codex' : 'bg-claude')} />
                        {t(`clients.${session.client}`, session.client)}
                      </span>
                    </td>
                    <td className={TABLE_CELL}>{session.project ?? t('timeline.noProject')}</td>
                    <td className={cn(TABLE_CELL, 'text-muted')}>{minutes === null ? t('timeline.ongoing') : t('sessions.minutes', { number: minutes })}</td>
                    <td className={TABLE_CELL}>{session.prompts}</td>
                    <td className={TABLE_CELL}>{session.delivered}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : null}
      </Panel>
    </div>
  );
}
