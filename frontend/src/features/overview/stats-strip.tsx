import { useTranslation } from 'react-i18next';
import { StatCard, type Stat } from '@/components/ui/stat-card';
import type { Overview } from '@/lib/api-types';
import { isToday } from '@/lib/time';

export function StatsStrip({ overview }: { overview: Overview }) {
  const { t } = useTranslation();
  const sessions = overview.recentSessions.filter((session) => isToday(session.started));
  const countClient = (name: string) => sessions.filter((session) => session.client === name).length;
  const saved = Object.entries(overview.savedToday);
  const savedTotal = saved.reduce((sum, [, number]) => sum + number, 0);
  const savedHint = saved.map(([type, number]) => `${number} ${t(`noteTypes.${type}`, type)}`).join(', ');
  const stats: Stat[] = [
    { label: t('stats.queue'), value: overview.queue.length, hint: t('stats.queueHint') },
    { label: t('stats.openTasks'), value: overview.openTasks, hint: t('stats.openTasksHint', { number: overview.taskProjects }) },
    { label: t('stats.savedToday'), value: savedTotal, hint: savedHint || t('stats.savedTodayNone') },
    {
      label: t('stats.sessionsToday'),
      value: sessions.length,
      hint: t('stats.sessionsTodayHint', { claude: countClient('claude'), codex: countClient('codex') }),
    },
    { label: t('stats.deliveredToday'), value: sessions.reduce((sum, session) => sum + session.delivered, 0), hint: t('stats.deliveredTodayHint') },
    { label: t('stats.memory'), value: overview.totalNotes, hint: t('stats.memoryHint', { number: overview.projects.length }) },
  ];
  return (
    <div className="grid shrink-0 grid-cols-6 gap-2.5">
      {stats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
      ))}
    </div>
  );
}
