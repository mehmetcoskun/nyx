import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { FIELD } from '@/components/ui/styles';
import type { Creation } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import type { StudioAction } from './use-studio-action';

type SceneFormProps = { scenes: Creation[]; canGenerate: boolean; isBusy: boolean; onMake: (action: StudioAction) => void };

const DESCRIPTION_ROWS = 4;

export function SceneForm({ scenes, canGenerate, isBusy, onMake }: SceneFormProps) {
  const { t } = useTranslation();
  const [description, setDescription] = useState('');
  const [from, setFrom] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onMake({ action: 'scene', description, from });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2.5 px-3.5 py-3">
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-muted">{t('studio.changeScene')}</span>
        <select value={from} onChange={(event) => setFrom(event.target.value)} className={FIELD}>
          <option value="">{t('studio.newScene')}</option>
          {scenes.flatMap((scene) =>
            scene.files.map((file) => (
              <option key={file} value={file}>
                {scene.title} · {file.split('/').at(-1)}
              </option>
            )),
          )}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] text-muted">{from ? t('studio.whatToChange') : t('studio.describeScene')}</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={DESCRIPTION_ROWS}
          placeholder={t('studio.sceneHint')}
          className={cn(FIELD, 'resize-y leading-normal')}
        />
      </label>
      <Button type="submit" disabled={!canGenerate || isBusy || description.trim().length === 0} className="self-start px-4 py-2 text-[13px]">
        {isBusy ? t('studio.making') : t('studio.make')}
      </Button>
      {canGenerate ? null : <p className="m-0 text-xs text-ink-soft">{t('studio.needsKey')}</p>}
    </form>
  );
}
