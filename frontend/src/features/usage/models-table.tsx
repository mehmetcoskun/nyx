import { useTranslation } from 'react-i18next';
import { TABLE_CELL, TABLE_HEAD } from '@/components/ui/styles';
import type { UsageReport } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { formatCompact, toPercent } from '@/lib/format-number';

export function ModelsTable({ models }: { models: UsageReport['models'] }) {
  const { t, i18n } = useTranslation();
  const total = models.reduce((sum, model) => sum + model.tokens, 0);
  return (
    <table className="w-full table-fixed border-separate border-spacing-0">
      <thead>
        <tr>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[40%]')}>
            {t('usage.model')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[18%]')}>
            {t('usage.agent')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[20%] text-right')}>
            {t('usage.tokens')}
          </th>
          <th scope="col" className={cn(TABLE_HEAD, 'w-[22%]')}>
            {t('usage.sharePart')}
          </th>
        </tr>
      </thead>
      <tbody>
        {models.map((model) => (
          <tr key={model.model}>
            <td className={cn(TABLE_CELL, 'truncate font-mono text-[13px]')}>{model.model}</td>
            <td className={TABLE_CELL}>{t(`clients.${model.client}`, model.client)}</td>
            <td className={cn(TABLE_CELL, 'text-right tabular-nums')}>{formatCompact(model.tokens, i18n.language)}</td>
            <td className={TABLE_CELL}>
              <div className="h-2 overflow-hidden rounded bg-canvas" title={`${toPercent(model.tokens, total)}%`}>
                <div
                  className={cn('h-full rounded', model.client === 'codex' ? 'bg-codex' : 'bg-claude')}
                  style={{ width: `${toPercent(model.tokens, total)}%` }}
                />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
