import { useTranslation } from 'react-i18next';
import type { QueueKind } from '@/lib/api-types';
import { cn } from '@/lib/class-names';

const KIND_STYLES: Record<QueueKind, string> = {
  rule: 'bg-ink text-white',
  dream: 'bg-accent-soft text-accent-ink',
  capture: 'bg-line-soft text-ink-soft',
  import: 'bg-line-soft text-ink-soft',
  stale: 'border border-control bg-panel text-ink-soft',
};

export function KindChip({ kind }: { kind: QueueKind }) {
  const { t } = useTranslation();
  return (
    <span className={cn('inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap', KIND_STYLES[kind])}>{t(`queue.kinds.${kind}`)}</span>
  );
}
