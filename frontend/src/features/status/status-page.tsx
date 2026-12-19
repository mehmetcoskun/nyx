import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Panel } from '@/components/ui/panel';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import type { CheckResult } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { EvidencePanels } from './evidence-panels';
import { useStatus } from './use-status';

const STATUS_STYLES: Record<CheckResult['status'], string> = {
  ok: 'bg-line-soft text-ok',
  warn: 'border border-control bg-panel text-ink-soft',
  fail: 'bg-fail-soft text-fail',
};

export function StatusPage() {
  const { t } = useTranslation();
  const status = useStatus();
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5">
      <Panel title={t('status.title')} className="max-h-[45%] shrink-0">
        {status.error ? <ErrorMessage error={status.error} /> : null}
        {status.data ? (
          <ul className="m-0 list-none p-0">
            {status.data.map((check) => (
              <li key={check.text} className="flex items-center gap-3 border-b border-line-soft px-3.5 py-2.5">
                <span className={cn('w-24 shrink-0 rounded px-1.5 py-0.5 text-center text-[11px] font-semibold', STATUS_STYLES[check.status])}>
                  {t(`status.${check.status}`)}
                </span>
                <span>{check.text}</span>
              </li>
            ))}
          </ul>
        ) : (
          <SkeletonLines size="long" />
        )}
      </Panel>
      <EvidencePanels />
    </div>
  );
}
