import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { Panel } from '@/components/ui/panel';
import { Segmented } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { buildRows, metricsOf, type Metric } from './machine-rows';
import { buildMachineStats } from './machine-stats';
import { PowerFlow } from './power-flow';
import { ProgramParts } from './program-parts';
import { useMachine } from './use-machine';

const STAT_SKELETONS = ['now', 'programs', 'cpu', 'memory', 'battery'];

export function MachinePage() {
  const { t, i18n } = useTranslation();
  const machine = useMachine();
  const [chosen, setChosen] = useState<Metric>('watts');
  const [picked, setPicked] = useState('');
  const report = machine.data;
  const metrics = metricsOf(report);
  const metric = metrics.includes(chosen) ? chosen : 'cpu';
  const rows = useMemo(() => (report ? buildRows(report, metric) : []), [report, metric]);
  const row = rows.find((entry) => entry.id === picked) ?? rows[0];
  if (report && !report.isSupported) return <Message>{t('machine.notHere')}</Message>;
  const title = row?.label ? t(`machine.${row.label}`) : row?.name;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5">
      <div className="flex shrink-0 items-center gap-3">
        <Segmented
          label={t('machine.measure')}
          value={metric}
          options={metrics.map((value) => ({ value, label: t(`machine.${value}`) }))}
          onChange={setChosen}
        />
        <span className="ml-auto text-[13px] text-muted">{t('machine.live')}</span>
      </div>
      {machine.error ? <ErrorMessage error={machine.error} /> : null}
      <div className="grid shrink-0 auto-cols-fr grid-flow-col gap-2.5">
        {report
          ? buildMachineStats(report, t, i18n.language).map((stat) => <StatCard key={stat.label} {...stat} />)
          : STAT_SKELETONS.map((key) => <Skeleton key={key} className="h-[84px] rounded-[10px]" />)}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] gap-2.5">
        <Panel title={t('machine.flow')}>
          <div className="relative h-full min-h-[380px]">
            {row ? <PowerFlow rows={rows} metric={metric} picked={row.id} onPick={setPicked} /> : <Skeleton className="absolute inset-3.5" />}
          </div>
        </Panel>
        <Panel title={title ?? t('machine.inside')} aside={row?.project}>
          {row ? <ProgramParts row={row} metric={metric} metrics={metrics} /> : <Skeleton className="m-3.5 h-[calc(100%-28px)]" />}
        </Panel>
      </div>
    </div>
  );
}
