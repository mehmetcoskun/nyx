import { useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { FIELD } from '@/components/ui/styles';
import { PlanEditor } from './plan-editor';
import { useVideoAction } from './use-video-action';
import { useVideoPlan } from './use-video-plan';

const VIDEO_FORMATS = ['story', 'wide', 'square'];
const SCENE_COUNTS = [3, 4, 5, 6, 8];
const DEFAULT_SCENES = 5;

export function VideoForm({ plan, canGenerate }: { plan: string | null; canGenerate: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [scenes, setScenes] = useState(DEFAULT_SCENES);
  const [format, setFormat] = useState('story');
  const action = useVideoAction();
  const current = useVideoPlan(plan);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    action.mutate(
      { action: 'plan', topic, scenes, format },
      { onSuccess: (made) => made && void navigate({ to: '/studio', search: { kind: 'video', plan: made.path } }) },
    );
  };

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-2.5 px-3.5 py-3">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] text-muted">{t('studio.topic')}</span>
          <input value={topic} onChange={(event) => setTopic(event.target.value)} placeholder={t('studio.topicHint')} className={FIELD} />
        </label>
        <div className="flex items-end gap-2">
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-[11px] text-muted">{t('studio.format')}</span>
            <select value={format} onChange={(event) => setFormat(event.target.value)} className={FIELD}>
              {VIDEO_FORMATS.map((id) => (
                <option key={id} value={id}>
                  {t(`studio.formats.${id}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-1">
            <span className="text-[11px] text-muted">{t('studio.sceneCount')}</span>
            <select value={scenes} onChange={(event) => setScenes(Number(event.target.value))} className={FIELD}>
              {SCENE_COUNTS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" disabled={!canGenerate || action.isPending || topic.trim().length === 0} className="px-4 py-2 text-[13px]">
            {t('studio.plan')}
          </Button>
        </div>
        {canGenerate ? null : <p className="m-0 text-xs text-ink-soft">{t('studio.needsKey')}</p>}
        {action.error ? <ErrorMessage error={action.error} /> : null}
      </form>
      {plan !== null && current.isPending ? <SkeletonLines /> : null}
      {current.data ? (
        <PlanEditor
          key={current.dataUpdatedAt}
          plan={current.data}
          isBusy={action.isPending}
          canGenerate={canGenerate}
          onSave={(next) => action.mutate({ action: 'save', plan: next })}
          onRender={(next) => action.mutate({ action: 'render', plan: next })}
        />
      ) : null}
    </>
  );
}
