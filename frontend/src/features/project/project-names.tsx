import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { ErrorMessage } from '@/components/ui/error-message';
import { GIANT_WORD } from '@/components/ui/styles';
import { useOverview } from '@/features/overview/use-overview';
import { HOME } from '@/lib/pages';

export function ProjectNames() {
  const { t } = useTranslation();
  const overview = useOverview();
  return (
    <Scene>
      {overview.error ? <ErrorMessage error={overview.error} /> : null}
      <nav aria-label={t('project.all')} className="columns-3 gap-x-[5vw] text-[clamp(22px,4.9vh,50px)] max-lg:columns-2 max-md:columns-1">
        {overview.data?.projects.map((project) => (
          <Link key={project.path} to={HOME} search={{ project: project.title }} className={`${GIANT_WORD} block`}>
            {project.title}
          </Link>
        ))}
      </nav>
    </Scene>
  );
}
