import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { Panel } from '@/components/ui/panel';
import { Segmented } from '@/components/ui/segmented';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { CaptureEditor } from './capture-editor';
import { CaptureForm } from './capture-form';
import { CapturesTable } from './captures-table';
import { useCaptureActions } from './use-capture-actions';
import { useCaptures } from './use-captures';

export const CAPTURE_FILTERS = ['all', 'ready', 'waiting', 'failed'] as const;
export type CaptureFilter = (typeof CAPTURE_FILTERS)[number];

type CapturePageProps = { filter: CaptureFilter; id: string | null };

export function CapturePage({ filter, id }: CapturePageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const list = useCaptures();
  const actions = useCaptureActions();
  const go = (next: { filter?: CaptureFilter; id?: string | undefined }) => void navigate({ to: '/capture', search: { filter, id: id ?? undefined, ...next } });
  const captures = list.data?.captures ?? [];
  const shown = captures.filter((capture) => filter === 'all' || capture.status === filter);
  const selected = captures.find((capture) => capture.id === id) ?? null;
  const leave = () => go({ id: undefined });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <CaptureForm
        projects={list.data?.projects ?? []}
        isBusy={actions.isPending}
        onCapture={(input, project) => actions.mutate({ action: 'create', input, project })}
        onUpload={(file, project) => actions.mutate({ action: 'upload', file, project })}
      />
      {actions.error ? (
        <div className="px-3.5 pt-2">
          <ErrorMessage error={actions.error} />
        </div>
      ) : null}
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] gap-2.5 p-3.5 pt-2.5">
        <Panel
          title={t('capture.list')}
          aside={
            <span className="flex justify-end">
              <Segmented
                label={t('capture.filter')}
                value={filter}
                options={CAPTURE_FILTERS.map((value) => ({ value, label: t(`capture.filters.${value}`) }))}
                onChange={(value) => go({ filter: value })}
              />
            </span>
          }
        >
          {list.error ? <ErrorMessage error={list.error} /> : null}
          {list.data ? <CapturesTable captures={shown} selectedId={id} onSelect={(next) => go({ id: next })} /> : <SkeletonLines size="long" />}
        </Panel>
        <Panel title={selected ? t(`capture.types.${selected.type}`) : t('capture.pick')}>
          {selected ? (
            <CaptureEditor
              key={`${selected.id}-${selected.status}`}
              capture={selected}
              isBusy={actions.isPending}
              onApprove={(draft) => actions.mutate({ action: 'approve', id: selected.id, draft }, { onSuccess: leave })}
              onSave={(draft) => actions.mutate({ action: 'save', id: selected.id, draft })}
              onDismiss={() => actions.mutate({ action: 'dismiss', id: selected.id }, { onSuccess: leave })}
              onRetry={() => actions.mutate({ action: 'retry', id: selected.id })}
            />
          ) : (
            <Message>{t('capture.pick')}</Message>
          )}
        </Panel>
      </div>
    </div>
  );
}
