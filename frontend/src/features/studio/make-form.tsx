import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { FIELD } from '@/components/ui/styles';
import { cn } from '@/lib/class-names';
import type { StudioAction } from './use-studio-action';

type MakeFormProps = { kind: 'image' | 'cover'; formats: string[]; canGenerate: boolean; isBusy: boolean; onMake: (action: StudioAction) => void };

const COUNTS = [1, 2, 3, 4];
const COVER_OPTIONS = 3;
const PROMPT_ROWS = 4;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-1 flex-col gap-1">
      <span className="text-[11px] text-muted">{label}</span>
      {children}
    </label>
  );
}

export function MakeForm({ kind, formats, canGenerate, isBusy, onMake }: MakeFormProps) {
  const { t } = useTranslation();
  const [text, setText] = useState({ prompt: '', title: '', subtitle: '', idea: '' });
  const [format, setFormat] = useState(kind === 'cover' ? 'youtube' : 'square');
  const [count, setCount] = useState(kind === 'cover' ? COVER_OPTIONS : 1);
  const main = kind === 'cover' ? text.title : text.prompt;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (kind === 'cover') onMake({ action: 'cover', title: text.title, subtitle: text.subtitle, idea: text.idea, format, count });
    else onMake({ action: 'image', prompt: text.prompt, format, count });
  };
  const set = (key: keyof typeof text, value: string) => setText({ ...text, [key]: value });

  return (
    <form onSubmit={submit} className="flex flex-col gap-2.5 px-3.5 py-3">
      {kind === 'cover' ? (
        <>
          <Field label={t('studio.coverTitle')}>
            <input value={text.title} onChange={(event) => set('title', event.target.value)} className={cn(FIELD, 'font-semibold')} />
          </Field>
          <Field label={t('studio.subtitle')}>
            <input value={text.subtitle} onChange={(event) => set('subtitle', event.target.value)} className={FIELD} />
          </Field>
          <Field label={t('studio.idea')}>
            <input value={text.idea} onChange={(event) => set('idea', event.target.value)} placeholder={t('studio.ideaHint')} className={FIELD} />
          </Field>
        </>
      ) : (
        <Field label={t('studio.prompt')}>
          <textarea
            value={text.prompt}
            onChange={(event) => set('prompt', event.target.value)}
            rows={PROMPT_ROWS}
            placeholder={t('studio.promptHint')}
            className={cn(FIELD, 'resize-y leading-normal')}
          />
        </Field>
      )}
      <div className="flex items-end gap-2">
        <Field label={t('studio.format')}>
          <select value={format} onChange={(event) => setFormat(event.target.value)} className={FIELD}>
            {formats.map((id) => (
              <option key={id} value={id}>
                {t(`studio.formats.${id}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('studio.count')}>
          <select value={count} onChange={(event) => setCount(Number(event.target.value))} className={FIELD}>
            {COUNTS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" disabled={!canGenerate || isBusy || main.trim().length === 0} className="px-4 py-2 text-[13px]">
          {isBusy ? t('studio.making') : t('studio.make')}
        </Button>
      </div>
      {canGenerate ? null : <p className="m-0 text-xs text-ink-soft">{t('studio.needsKey')}</p>}
    </form>
  );
}
