import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { UsageReport } from '@/lib/api-types';
import { HALF } from '@/lib/constants';
import { formatCompact, PERCENT } from '@/lib/format-number';
import { formatDay } from '@/lib/time';

type DailyChartProps = { daily: UsageReport['daily']; client: string };

const NO_HOVER = -1;
// Keeps the tooltip inside the panel when the last bars are hovered.
const MAX_TIP_LEFT = 78;

export function DailyChart({ daily, client }: DailyChartProps) {
  const { t, i18n } = useTranslation();
  const [hovered, setHovered] = useState(NO_HOVER);
  const isClaudeShown = client !== 'codex';
  const isCodexShown = client !== 'claude';
  const totals = daily.map((day) => (isClaudeShown ? day.claude : 0) + (isCodexShown ? day.codex : 0));
  const max = Math.max(1, ...totals);
  const height = (value: number) => `${(value / max) * PERCENT}%`;
  const tip = daily[hovered];
  return (
    <div className="relative flex h-full flex-col px-3.5 pt-3 pb-2.5">
      <div className="relative flex min-h-0 flex-1 items-end gap-1.5 border-b border-line" onMouseLeave={() => setHovered(NO_HOVER)}>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-line-soft" />
        <span className="absolute top-[-2px] left-0 bg-panel pr-1 text-[11px] text-muted">{formatCompact(max, i18n.language)}</span>
        {daily.map((day, index) => {
          const isDimmed = hovered !== NO_HOVER && hovered !== index;
          const hasCodexOnTop = isCodexShown && day.codex > 0;
          return (
            <div
              key={day.day}
              onMouseEnter={() => setHovered(index)}
              className={`flex h-full flex-1 flex-col justify-end gap-0.5 ${isDimmed ? 'opacity-55' : ''}`}
            >
              {isCodexShown ? <div className="rounded-t bg-codex" style={{ height: height(day.codex) }} /> : null}
              {isClaudeShown ? <div className={`bg-claude ${hasCodexOnTop ? '' : 'rounded-t'}`} style={{ height: height(day.claude) }} /> : null}
            </div>
          );
        })}
      </div>
      <div className="flex gap-1.5 pt-1.5">
        {daily.map((day) => (
          <span key={day.day} className="flex-1 truncate text-center text-[11px] text-muted">
            {formatDay(day.day, i18n.language)}
          </span>
        ))}
      </div>
      {tip ? (
        <div
          className="pointer-events-none absolute top-3.5 min-w-[150px] rounded-lg bg-ink px-2.5 py-2 text-[13px] text-on-ink"
          style={{ left: `${Math.min(MAX_TIP_LEFT, ((hovered + HALF) / daily.length) * PERCENT)}%` }}
        >
          <div className="mb-1 font-semibold">{formatDay(tip.day, i18n.language)}</div>
          <div className="flex justify-between gap-4">
            <span>{t('clients.claude')}</span>
            <b>{formatCompact(tip.claude, i18n.language)}</b>
          </div>
          <div className="flex justify-between gap-4">
            <span>{t('clients.codex')}</span>
            <b>{formatCompact(tip.codex, i18n.language)}</b>
          </div>
        </div>
      ) : null}
    </div>
  );
}
