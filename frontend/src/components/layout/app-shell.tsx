import { useLocation } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BrainStage } from '@/features/brain/brain-stage';
import { INNER_PAGES } from '@/lib/pages';
import { TopBar } from './top-bar';

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const pathname = useLocation({ select: (location) => location.pathname });
  const page = INNER_PAGES.find((entry) => entry.to === pathname);
  return (
    <div className="relative flex h-full flex-col overflow-hidden max-md:h-auto max-md:min-h-full">
      <TopBar />
      <BrainStage />
      {page ? (
        <main className="flex min-h-0 flex-1 flex-col">
          <h1 className="m-0 ml-[162px] h-16 shrink-0 truncate text-[44px] leading-[64px] font-extrabold tracking-[-0.045em] max-md:ml-[138px] max-md:text-[32px]">
            {t(page.label)}
          </h1>
          <div className="flex min-h-0 flex-1 flex-col overflow-auto px-[26px] pt-1 max-md:px-0.5">
            <div className="flex min-h-[560px] min-w-[980px] flex-1 flex-col">{children}</div>
          </div>
        </main>
      ) : (
        <main className="pointer-events-none relative z-[1] flex min-h-0 flex-1 flex-col">{children}</main>
      )}
    </div>
  );
}
