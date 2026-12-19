import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import type { SessionRecord } from '@/lib/api-types';
import { formatTime, hourOf } from '@/lib/time';

const MIN_SPAN_HOURS = 8;
const HOURS_PER_DAY = 24;
const TICK_HOURS = 2;
const PERCENT = 100;
const MIN_WIDTH_PERCENT = 1.5;
const CODEX = 'codex';

type Range = { start: number; span: number };

// The window follows the day's work instead of a fixed clock, but never shrinks below a working day.
function dayRange(sessions: SessionRecord[], now: string): Range {
  const starts = sessions.map((session) => hourOf(session.started));
  const ends = sessions.map((session) => hourOf(session.ended ?? now));
  let start = Math.floor(Math.min(...starts));
  let end = Math.min(HOURS_PER_DAY, Math.ceil(Math.max(...ends)));
  if (end - start < MIN_SPAN_HOURS) end = Math.min(HOURS_PER_DAY, start + MIN_SPAN_HOURS);
  if (end - start < MIN_SPAN_HOURS) start = end - MIN_SPAN_HOURS;
  return { start, span: end - start };
}

function groupByProject(sessions: SessionRecord[], fallback: string): [string, SessionRecord[]][] {
  const groups = new Map<string, SessionRecord[]>();
  for (const session of sessions) {
    const name = session.project ?? fallback;
    groups.set(name, [...(groups.get(name) ?? []), session]);
  }
  return [...groups.entries()];
}

export function SessionTimeline({ sessions, now }: { sessions: SessionRecord[]; now: string }) {
  const { t, i18n } = useTranslation();
  if (sessions.length === 0) return <Message>{t('timeline.empty')}</Message>;
  const range = dayRange(sessions, now);
  const position = (hour: number) => ((hour - range.start) / range.span) * PERCENT;
  const ticks = Array.from({ length: Math.floor(range.span / TICK_HOURS) + 1 }, (_, index) => range.start + index * TICK_HOURS);
  return (
    <div className="flex h-full flex-col gap-2.5 px-3.5 py-2.5">
      <div className="relative ml-[106px] h-3 font-mono text-[10px] text-muted">
        {ticks.map((hour) => (
          <span key={hour} className="absolute -translate-x-1/2" style={{ left: `${position(hour)}%` }}>
            {String(hour % HOURS_PER_DAY).padStart(2, '0')}
          </span>
        ))}
      </div>
      {groupByProject(sessions, t('timeline.noProject')).map(([project, items]) => (
        <div key={project} className="grid grid-cols-[96px_1fr] items-center gap-2.5">
          <span className="truncate text-xs font-medium">{project}</span>
          <div className="relative h-[22px] overflow-hidden rounded bg-canvas">
            {items.map((session) => {
              const left = position(hourOf(session.started));
              const width = Math.max(MIN_WIDTH_PERCENT, position(hourOf(session.ended ?? now)) - left);
              const label = `${formatTime(session.started, i18n.language)}–${session.ended ? formatTime(session.ended, i18n.language) : t('timeline.ongoing')}`;
              return (
                <div
                  key={session.id}
                  title={label}
                  className={`absolute inset-y-0 flex items-center overflow-hidden rounded px-1.5 text-[11px] whitespace-nowrap text-white ${session.client === CODEX ? 'bg-accent' : 'bg-ink'}`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                >
                  {label}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div className="mt-auto flex gap-3.5 text-[11px] text-muted">
        <span>{t('clients.claude')}</span>
        <span className="text-accent">{t('clients.codex')}</span>
      </div>
    </div>
  );
}
