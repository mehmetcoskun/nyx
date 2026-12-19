import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { FIELD } from '@/components/ui/styles';
import type { Brand } from '@/lib/api-types';
import { cn } from '@/lib/class-names';

type BrandFormProps = { brand: Brand; isBusy: boolean; onSave: (brand: Brand) => void };

const COLORS = ['ink', 'accent', 'paper'] as const;
const TEXTS = ['name', 'font', 'voice', 'logo'] as const;

export function BrandForm({ brand, isBusy, onSave }: BrandFormProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(brand);
  const change = (key: keyof Brand, value: string) => setDraft({ ...draft, [key]: value });
  return (
    <div className="flex flex-col gap-2 border-t border-line-soft px-3.5 py-3">
      <div className="text-xs font-semibold">{t('studio.brand')}</div>
      <div className="grid grid-cols-3 gap-2">
        {COLORS.map((key) => (
          <label key={key} className="flex flex-col gap-1">
            <span className="text-[11px] text-muted">{t(`studio.brandFields.${key}`)}</span>
            <span className="flex items-center gap-1.5">
              <input
                type="color"
                value={draft[key]}
                onChange={(event) => change(key, event.target.value)}
                className="size-7 shrink-0 cursor-pointer rounded border border-line bg-panel p-0.5"
              />
              <input value={draft[key]} onChange={(event) => change(key, event.target.value)} className={cn(FIELD, 'w-full min-w-0 font-mono text-xs')} />
            </span>
          </label>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {TEXTS.map((key) => (
          <label key={key} className="flex flex-col gap-1">
            <span className="text-[11px] text-muted">{t(`studio.brandFields.${key}`)}</span>
            <input value={draft[key]} onChange={(event) => change(key, event.target.value)} placeholder={t(`studio.brandHints.${key}`)} className={FIELD} />
          </label>
        ))}
      </div>
      <Button variant="secondary" disabled={isBusy} onClick={() => onSave(draft)} className="self-start">
        {t('studio.saveBrand')}
      </Button>
    </div>
  );
}
