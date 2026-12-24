import type { ReactNode } from 'react';
import { cn } from '@/lib/class-names';

type PanelProps = { title: ReactNode; aside?: ReactNode; className?: string; children: ReactNode };

// Panels keep their own scroll, so the page itself never grows past the window.
export function Panel({ title, aside, className, children }: PanelProps) {
  return (
    <section className={cn('flex min-h-0 min-w-0 flex-col overflow-hidden rounded-[10px] border border-line bg-panel', className)}>
      <header className="flex items-center gap-2 border-b border-line-soft px-3.5 py-2.5 text-[13px] font-semibold">
        {title}
        {aside ? <span className="ml-auto truncate font-normal text-muted">{aside}</span> : null}
      </header>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </section>
  );
}
