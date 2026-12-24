import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { GIANT_WORD } from '@/components/ui/styles';
import { useOverview } from '@/features/overview/use-overview';
import { APPROVALS, INNER_PAGES } from '@/lib/pages';

const COUNT = 'ml-2 align-super text-lg tracking-normal text-muted';

export function MenuPage() {
  const { t } = useTranslation();
  const overview = useOverview().data;
  const counts: Record<string, number | undefined> = { [APPROVALS]: overview?.queue.length, '/tasks': overview?.openTasks };
  return (
    <Scene>
      <nav aria-label={t('nav.menu')} className="flex flex-col text-[clamp(28px,6.1vh,62px)]">
        {[{ to: APPROVALS, label: 'nav.approvals' } as const, ...INNER_PAGES].map((page) => (
          <Link key={page.to} to={page.to} className={GIANT_WORD}>
            {t(page.label)}
            {counts[page.to] ? <span className={COUNT}>{counts[page.to]}</span> : null}
          </Link>
        ))}
      </nav>
    </Scene>
  );
}
