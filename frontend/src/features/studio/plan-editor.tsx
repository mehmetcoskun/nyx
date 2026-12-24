import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { FIELD, TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { VideoPlan } from '@/lib/api-types';
import { cn } from '@/lib/class-names';

const MIN_SECONDS = 2;
const MAX_SECONDS = 10;

type PlanEditorProps = { plan: VideoPlan; isBusy: boolean; canGenerate: boolean; onSave: (plan: VideoPlan) => void; onRender: (plan: VideoPlan) => void };

export function PlanEditor({ plan, isBusy, canGenerate, onSave, onRender }: PlanEditorProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(plan);
  const setScene = (index: number, key: 'caption' | 'picture' | 'seconds', value: string) =>
    setDraft({ ...draft, scenes: draft.scenes.map((scene, at) => (at === index ? { ...scene, [key]: key === 'seconds' ? Number(value) : value } : scene)) });
  const isMissingPictures = draft.scenes.some((scene) => !scene.image);

  return (
    <div className="flex flex-col gap-2 border-t border-line-soft px-3.5 py-3">
      <div className="text-[13px] font-semibold">{draft.title}</div>
      <div className="overflow-auto rounded-lg border border-line-soft">
        <table className="w-full table-fixed border-separate border-spacing-0">
          <thead>
            <tr>
              <th scope="col" className={cn(TABLE_HEAD, 'w-8')}>
                #
              </th>
              <th scope="col" className={TABLE_HEAD}>
                {t('studio.caption')}
              </th>
              <th scope="col" className={TABLE_HEAD}>
                {t('studio.picture')}
              </th>
              <th scope="col" className={cn(TABLE_HEAD, 'w-16')}>
                {t('studio.seconds')}
              </th>
            </tr>
          </thead>
          <tbody>
            {draft.scenes.map((scene, index) => (
              <tr key={`${plan.path}-${index}`}>
                <td className={cn(TABLE_CELL, 'text-muted')}>{index + 1}</td>
                <td className={TABLE_CELL}>
                  <input
                    value={scene.caption}
                    onChange={(event) => setScene(index, 'caption', event.target.value)}
                    aria-label={t('studio.caption')}
                    className={cn(FIELD, 'w-full text-[13px]')}
                  />
                </td>
                <td className={TABLE_CELL}>
                  <input
                    value={scene.picture}
                    onChange={(event) => setScene(index, 'picture', event.target.value)}
                    aria-label={t('studio.picture')}
                    disabled={Boolean(scene.image)}
                    className={cn(FIELD, 'w-full text-[13px] disabled:text-muted')}
                  />
                </td>
                <td className={TABLE_CELL}>
                  <input
                    type="number"
                    min={MIN_SECONDS}
                    max={MAX_SECONDS}
                    value={scene.seconds}
                    onChange={(event) => setScene(index, 'seconds', event.target.value)}
                    aria-label={t('studio.seconds')}
                    className={cn(FIELD, 'w-full text-[13px]')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">{t('studio.music')}</span>
        <input value={draft.music} onChange={(event) => setDraft({ ...draft, music: event.target.value })} placeholder="media/music.mp3" className={FIELD} />
      </label>
      <div className="flex items-center gap-2">
        <Button disabled={isBusy || (isMissingPictures && !canGenerate)} onClick={() => onRender(draft)}>
          {isBusy ? t('studio.making') : t('studio.render')}
        </Button>
        <Button variant="secondary" disabled={isBusy} onClick={() => onSave(draft)}>
          {t('studio.savePlan')}
        </Button>
        <span className="ml-auto truncate font-mono text-xs text-muted">{plan.path}/plan.json</span>
      </div>
    </div>
  );
}
