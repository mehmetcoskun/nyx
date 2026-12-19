import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Panel } from '@/components/ui/panel';
import { Segmented } from '@/components/ui/segmented';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { BrandForm } from './brand-form';
import { Gallery } from './gallery';
import { MakeForm } from './make-form';
import { SceneForm } from './scene-form';
import { useStudio } from './use-studio';
import { useStudioAction } from './use-studio-action';
import { VideoForm } from './video-form';

export const STUDIO_KINDS = ['image', 'cover', 'video', 'scene'] as const;
export type StudioKind = (typeof STUDIO_KINDS)[number];

export function StudioPage({ kind, plan }: { kind: StudioKind; plan: string | null }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const studio = useStudio();
  const action = useStudioAction();
  const data = studio.data;
  const shown = data?.creations.filter((creation) => creation.kind === kind) ?? [];

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] gap-2.5 p-3.5">
      <Panel
        title={t('studio.title')}
        aside={
          <span className="flex justify-end">
            <Segmented
              label={t('studio.kind')}
              value={kind}
              options={STUDIO_KINDS.map((value) => ({ value, label: t(`studio.kinds.${value}`) }))}
              onChange={(value) => void navigate({ to: '/studio', search: { kind: value } })}
            />
          </span>
        }
      >
        {studio.error ? <ErrorMessage error={studio.error} /> : null}
        {data ? (
          <>
            {kind === 'video' ? <VideoForm plan={plan} canGenerate={data.canGenerate} /> : null}
            {kind === 'scene' ? (
              <SceneForm scenes={shown} canGenerate={data.canGenerate} isBusy={action.isPending} onMake={(request) => action.mutate(request)} />
            ) : null}
            {kind === 'image' || kind === 'cover' ? (
              <MakeForm
                key={kind}
                kind={kind}
                formats={data.formats}
                canGenerate={data.canGenerate}
                isBusy={action.isPending}
                onMake={(request) => action.mutate(request)}
              />
            ) : null}
            {action.error ? (
              <div className="px-3.5 pb-2">
                <ErrorMessage error={action.error} />
              </div>
            ) : null}
            <BrandForm brand={data.brand} isBusy={action.isPending} onSave={(brand) => action.mutate({ action: 'brand', brand })} />
          </>
        ) : (
          <SkeletonLines />
        )}
      </Panel>
      <Panel title={t(`studio.kinds.${kind}`)} aside={data ? String(shown.length) : null}>
        {data ? <Gallery creations={shown} /> : <SkeletonLines size="long" />}
      </Panel>
    </div>
  );
}
