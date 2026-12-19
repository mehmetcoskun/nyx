import { useTranslation } from 'react-i18next';
import type { CaptureStatus } from '@/lib/api-types';
import { cn } from '@/lib/class-names';

const STYLES: Record<CaptureStatus, string> = {
  ready: 'bg-accent-soft text-accent-ink',
  working: 'bg-subtle text-ink-soft',
  waiting: 'border border-control text-ink-soft',
  failed: 'bg-fail-soft text-fail',
};

export function CaptureStatusChip({ status }: { status: CaptureStatus }) {
  const { t } = useTranslation();
  return (
    <span className={cn('inline-block max-w-full truncate rounded px-1.5 py-0.5 text-[11px] font-semibold', STYLES[status])}>
      {t(`capture.status.${status}`)}
    </span>
  );
}
