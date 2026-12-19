import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Panel } from '@/components/ui/panel';
import { Skeleton } from '@/components/ui/skeleton';
import { DreamButton } from '@/features/queue/dream-button';
import { QueueEditor, type Draft } from '@/features/queue/queue-editor';
import { QueueTable } from '@/features/queue/queue-table';
import { useQueueAction } from '@/features/queue/use-queue-action';
import type { QueueItem } from '@/lib/api-types';
import { formatTime, isToday, toIso } from '@/lib/time';
import { DeliveryList } from './delivery-list';
import { ProjectsList } from './projects-list';
import { SessionTimeline } from './session-timeline';
import { StatsStrip } from './stats-strip';
import { useOverview } from './use-overview';

const STAT_COUNT = 6;

function LoadingOverview() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5" aria-busy="true">
      <div className="grid grid-cols-6 gap-2.5">
        {Array.from({ length: STAT_COUNT }, (_, index) => (
          <Skeleton key={index} className="h-[74px] rounded-[10px]" />
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-[1.55fr_1fr_0.9fr] gap-2.5">
        <Skeleton className="rounded-[10px]" />
        <Skeleton className="rounded-[10px]" />
        <Skeleton className="rounded-[10px]" />
      </div>
    </div>
  );
}

export function OverviewPage() {
  const { t, i18n } = useTranslation();
  const overview = useOverview();
  const action = useQueueAction();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

  if (overview.error) return <ErrorMessage error={overview.error} />;
  if (!overview.data) return <LoadingOverview />;
  const { queue, recentSessions, lastDelivery, projects } = overview.data;
  const selected = queue.find((item) => item.id === selectedId) ?? queue[0] ?? null;
  const draftOf = (item: QueueItem): Draft => drafts[item.id] ?? { title: item.title, body: item.body };
  const approve = (item: QueueItem) => action.mutate({ action: 'approve', id: item.id, ...draftOf(item) });
  const dismiss = (item: QueueItem) => action.mutate({ action: 'dismiss', id: item.id });
  const deliveryAside = lastDelivery ? [lastDelivery.project, formatTime(lastDelivery.at, i18n.language)].filter(Boolean).join(' · ') : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5">
      <StatsStrip overview={overview.data} />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)_minmax(0,0.9fr)] grid-rows-[minmax(0,1.2fr)_minmax(0,1fr)] gap-2.5">
        <Panel
          title={
            <>
              {t('queue.title')}
              <span className="rounded-full bg-ink px-[7px] py-px text-[11px] text-white">{queue.length}</span>
            </>
          }
          aside={
            action.error ? (
              <span className="text-fail">{action.error.message}</span>
            ) : (
              <DreamButton last={overview.data.lastDream} canDream={overview.data.canDream} />
            )
          }
        >
          <QueueTable
            items={queue}
            selectedId={selected?.id ?? null}
            isBusy={action.isPending}
            onSelect={(item) => setSelectedId(item.id)}
            onApprove={approve}
            onDismiss={dismiss}
          />
        </Panel>
        <Panel title={selected ? t(`queue.kinds.${selected.kind}`) : t('editor.body')} aside={selected?.source}>
          <QueueEditor
            item={selected}
            draft={selected ? draftOf(selected) : { title: '', body: '' }}
            onChange={(draft) => selected && setDrafts({ ...drafts, [selected.id]: draft })}
          />
        </Panel>
        <Panel title={t('projects.title')} className="row-span-2">
          <ProjectsList projects={projects} />
        </Panel>
        <Panel title={t('timeline.title')}>
          <SessionTimeline sessions={recentSessions.filter((session) => isToday(session.started))} now={toIso(overview.dataUpdatedAt)} />
        </Panel>
        <Panel title={t('delivery.title')} aside={deliveryAside}>
          <DeliveryList delivery={lastDelivery} />
        </Panel>
      </div>
    </div>
  );
}
