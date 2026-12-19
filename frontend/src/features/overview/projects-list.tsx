import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import type { ProjectSummary } from '@/lib/api-types';
import { formatMoment } from '@/lib/time';

export function ProjectsList({ projects }: { projects: ProjectSummary[] }) {
  const { t, i18n } = useTranslation();
  if (projects.length === 0) return <Message>{t('projects.empty')}</Message>;
  return (
    <ul className="m-0 list-none p-0">
      {projects.map((project) => (
        <li key={project.path} className="flex flex-col gap-1 border-b border-line-soft px-3.5 py-2.5">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold">{project.title}</span>
            {project.lastSeen ? <span className="ml-auto text-[11px] text-muted">{formatMoment(project.lastSeen, i18n.language)}</span> : null}
          </div>
          <p className="m-0 line-clamp-3 text-xs leading-snug text-ink-soft">{project.resume ?? t('projects.noResume')}</p>
          <div className="flex gap-2.5 text-[11px] text-muted">
            <span>{project.openTasks > 0 ? t('projects.openTasks', { number: project.openTasks }) : t('projects.noTasks')}</span>
            <span>{t('projects.notes', { number: project.notes })}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
