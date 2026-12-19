import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import type { DreamResult } from '@/lib/api-types';
import { formatMoment } from '@/lib/time';
import { useDream } from './use-dream';

type DreamButtonProps = { last: DreamResult | null; canDream: boolean };

// Dreaming reads the last week of messages and asks a model, so it can take half a minute; the button says so while it runs.
export function DreamButton({ last, canDream }: DreamButtonProps) {
  const { t, i18n } = useTranslation();
  const dream = useDream();
  const result = dream.data ?? last;
  const label = result ? t('dream.last', { when: formatMoment(result.at, i18n.language), added: result.added }) : t('dream.never');
  const status = canDream ? label : t('dream.needsKey');
  return (
    <span className="flex items-center justify-end gap-2">
      <span className="truncate">{dream.error ? <span className="text-fail">{dream.error.message}</span> : status}</span>
      <Button variant="secondary" disabled={!canDream || dream.isPending} onClick={() => dream.mutate()} title={t('dream.hint')}>
        {dream.isPending ? t('dream.running') : t('dream.run')}
      </Button>
    </span>
  );
}
