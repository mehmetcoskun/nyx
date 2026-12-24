import { useNavigate } from '@tanstack/react-router';
import type { TFunction } from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ClientLegend } from '@/components/ui/client-legend';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { Panel } from '@/components/ui/panel';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard, type Stat } from '@/components/ui/stat-card';
import type { UsageReport } from '@/lib/api-types';
import { formatCompact, toPercent } from '@/lib/format-number';
import { DailyChart } from './daily-chart';
import { ModelsTable } from './models-table';
import { ProjectUsageTable } from './project-usage-table';
import { TopSessionsTable } from './top-sessions-table';
import { useUsage } from './use-usage';

export const USAGE_RANGES = [1, 7, 14] as const;
export const USAGE_CLIENTS = ['all', 'claude', 'codex'] as const;
type UsagePageProps = { days: (typeof USAGE_RANGES)[number]; client: (typeof USAGE_CLIENTS)[number] };

const RANGE_LABELS = { 1: 'usage.today', 7: 'usage.week', 14: 'usage.twoWeeks' } as const;
const CLIENT_LABELS = { all: 'usage.all', claude: 'clients.claude', codex: 'clients.codex' } as const;

function buildStats(report: UsageReport, t: TFunction, language: string): Stat[] {
  const { totals } = report;
  const total = totals.claude + totals.codex;
  const input = totals.input + totals.cacheRead + totals.cacheWrite;
  return [
    { label: t('usage.total'), value: formatCompact(total, language), hint: t('usage.totalHint') },
    { label: t('clients.claude'), value: formatCompact(totals.claude, language), hint: t('usage.share', { number: toPercent(totals.claude, total) }) },
    { label: t('clients.codex'), value: formatCompact(totals.codex, language), hint: t('usage.share', { number: toPercent(totals.codex, total) }) },
    { label: t('usage.cached'), value: `%${toPercent(totals.cacheRead, input)}`, hint: t('usage.cachedHint') },
    {
      label: t('usage.sessions'),
      value: report.sessions,
      hint: t('usage.sessionsHint', { tokens: formatCompact(report.sessions > 0 ? total / report.sessions : 0, language) }),
    },
    { label: t('usage.delivered'), value: report.delivered, hint: t('usage.deliveredHint') },
  ];
}

function Filled({ report, isEmpty, children }: { report: UsageReport | undefined; isEmpty: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  if (!report) return <Skeleton className="m-3.5 h-[calc(100%-28px)]" />;
  return isEmpty ? <Message>{t('usage.empty')}</Message> : children;
}

export function UsagePage({ days, client }: UsagePageProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const usage = useUsage(days, client);
  const report = usage.data;
  const isEmpty = report !== undefined && report.totals.claude + report.totals.codex === 0;
  const change = (next: Partial<UsagePageProps>) => void navigate({ to: '/usage', search: { days, client, ...next } });
  const stats = report ? buildStats(report, t, i18n.language) : null;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5">
      <div className="flex shrink-0 items-center gap-3">
        <Segmented
          label={t('usage.range')}
          value={days}
          options={USAGE_RANGES.map((value) => ({ value, label: t(RANGE_LABELS[value]) }))}
          onChange={(value) => change({ days: value })}
        />
        <Segmented
          label={t('usage.agent')}
          value={client}
          options={USAGE_CLIENTS.map((value) => ({ value, label: t(CLIENT_LABELS[value]) }))}
          onChange={(value) => change({ client: value })}
        />
        <span className="ml-auto text-[13px] text-muted">{report ? t('usage.source') : t('usage.firstRead')}</span>
      </div>
      {usage.error ? <ErrorMessage error={usage.error} /> : null}
      <div className="grid shrink-0 grid-cols-6 gap-2.5">
        {stats
          ? stats.map((stat) => <StatCard key={stat.label} {...stat} />)
          : USAGE_CLIENTS.concat(USAGE_CLIENTS).map((key, index) => <Skeleton key={`${key}-${index}`} className="h-[74px] rounded-[10px]" />)}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] grid-rows-[minmax(0,1.1fr)_minmax(0,1fr)] gap-2.5">
        <Panel title={t('usage.title')} aside={<ClientLegend />}>
          <Filled report={report} isEmpty={isEmpty}>
            {report ? <DailyChart daily={report.daily} client={client} /> : null}
          </Filled>
        </Panel>
        <Panel title={t('usage.models')}>
          <Filled report={report} isEmpty={isEmpty}>
            {report ? <ModelsTable models={report.models} /> : null}
          </Filled>
        </Panel>
        <Panel title={t('usage.projects')} aside={t('usage.projectsHint')}>
          <Filled report={report} isEmpty={isEmpty}>
            {report ? <ProjectUsageTable projects={report.projects} /> : null}
          </Filled>
        </Panel>
        <Panel title={t('usage.top')}>
          <Filled report={report} isEmpty={isEmpty}>
            {report ? <TopSessionsTable sessions={report.topSessions} /> : null}
          </Filled>
        </Panel>
      </div>
    </div>
  );
}
