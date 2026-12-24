import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { ErrorMessage } from '@/components/ui/error-message';
import { SceneTitle } from '@/components/ui/scene-title';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { PILL, PILL_VARIANTS, WORD } from '@/components/ui/styles';
import { useOverview } from '@/features/overview/use-overview';
import { cn } from '@/lib/class-names';
import { HOME } from '@/lib/pages';
import { ApprovalCard } from './approval-card';
import { DreamButton } from './dream-button';
import { useQueueAction } from './use-queue-action';
import { useUndoDecision } from './use-undo-decision';

export function ApprovalsPage({ id }: { id: string | null }) {
  const { t } = useTranslation();
  const overview = useOverview();
  const action = useQueueAction();
  const undo = useUndoDecision();
  const [hasDecided, setHasDecided] = useState(false);
  const error = overview.error ?? action.error ?? undo.error;
  const decided = { onSuccess: () => setHasDecided(true) };
  const item = overview.data?.queue.find((entry) => entry.id === id) ?? overview.data?.queue[0];

  return (
    <Scene>
      {error ? <ErrorMessage error={error} /> : null}
      {overview.isPending ? <SkeletonLines /> : null}
      {item ? (
        <ApprovalCard
          key={item.id}
          item={item}
          isBusy={action.isPending || undo.isPending}
          onApprove={(title, body) => action.mutate({ action: 'approve', id: item.id, title, body }, decided)}
          onDismiss={() => action.mutate({ action: 'dismiss', id: item.id }, decided)}
        />
      ) : null}
      {overview.data && !item ? (
        <>
          <SceneTitle>{t('approvals.done')}</SceneTitle>
          <Link to={HOME} className={cn(PILL, PILL_VARIANTS.solid, 'mt-9')}>
            {t('approvals.toProjects')}
          </Link>
        </>
      ) : null}
      {overview.data ? (
        <div className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-2 text-base">
          {hasDecided ? (
            <button type="button" disabled={undo.isPending} onClick={() => undo.mutate(undefined, { onSuccess: () => setHasDecided(false) })} className={WORD}>
              {t('approvals.undo')}
            </button>
          ) : null}
          {overview.data.queue.length > 1 ? <span className="text-muted">{t('approvals.left', { number: overview.data.queue.length })}</span> : null}
          <DreamButton last={overview.data.lastDream} canDream={overview.data.canDream} />
        </div>
      ) : null}
    </Scene>
  );
}
