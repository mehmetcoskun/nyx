import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { Panel } from '@/components/ui/panel';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import { cn } from '@/lib/class-names';
import { formatMoment } from '@/lib/time';
import { useEvidence } from './use-evidence';

export function EvidencePanels() {
  const { t, i18n } = useTranslation();
  const evidence = useEvidence();
  const data = evidence.data;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-2.5">
      <Panel title={t('evidence.checks')} aside={data ? String(data.checks.length) : null}>
        {evidence.error ? <ErrorMessage error={evidence.error} /> : null}
        {data && data.checks.length === 0 ? <Message>{t('evidence.noChecks')}</Message> : null}
        {data && data.checks.length > 0 ? (
          <table className="w-full table-fixed border-separate border-spacing-0">
            <thead>
              <tr>
                <th scope="col" className={cn(TABLE_HEAD, 'w-[45%]')}>
                  {t('evidence.rule')}
                </th>
                <th scope="col" className={TABLE_HEAD}>
                  {t('evidence.pattern')}
                </th>
                <th scope="col" className={cn(TABLE_HEAD, 'w-[22%]')}>
                  {t('evidence.scope')}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.checks.map((check) => (
                <tr key={check.path} className="hover:bg-subtle">
                  <td className={cn(TABLE_CELL, 'truncate')}>
                    <Link to="/notes" search={{ path: check.path }} className="font-medium text-ink no-underline hover:underline">
                      {check.title}
                    </Link>
                  </td>
                  <td className={cn(TABLE_CELL, 'truncate font-mono text-[13px]')}>{check.pattern}</td>
                  <td className={cn(TABLE_CELL, 'text-ink-soft')}>{t(`evidence.scopes.${check.scope}`)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
        {data ? null : <SkeletonLines />}
      </Panel>
      <Panel title={t('evidence.caught')} aside={t('evidence.caughtHint')}>
        {data && data.violations.length === 0 ? <Message>{t('evidence.noViolations')}</Message> : null}
        {data && data.violations.length > 0 ? (
          <table className="w-full table-fixed border-separate border-spacing-0">
            <thead>
              <tr>
                <th scope="col" className={cn(TABLE_HEAD, 'w-[14%]')}>
                  {t('evidence.when')}
                </th>
                <th scope="col" className={cn(TABLE_HEAD, 'w-[30%]')}>
                  {t('evidence.rule')}
                </th>
                <th scope="col" className={cn(TABLE_HEAD, 'w-[14%]')}>
                  {t('evidence.where')}
                </th>
                <th scope="col" className={TABLE_HEAD}>
                  {t('evidence.found')}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.violations.map((violation) => (
                <tr key={`${violation.at}-${violation.path}`}>
                  <td className={cn(TABLE_CELL, 'whitespace-nowrap text-muted')}>{formatMoment(violation.at, i18n.language)}</td>
                  <td className={cn(TABLE_CELL, 'truncate font-medium')}>{violation.rule}</td>
                  <td className={cn(TABLE_CELL, 'truncate text-ink-soft')}>{[violation.client, violation.project].filter(Boolean).join(' · ')}</td>
                  <td className={cn(TABLE_CELL, 'truncate font-mono text-[13px]')} title={violation.evidence}>
                    {violation.evidence}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </Panel>
    </div>
  );
}
