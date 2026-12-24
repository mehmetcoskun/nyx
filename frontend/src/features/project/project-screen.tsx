import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { WORD } from '@/components/ui/styles';
import type { ProjectSummary } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { APPROVALS, HOME } from '@/lib/pages';
import { toPlainText } from '@/lib/plain-text';
import { formatMoment } from '@/lib/time';
import { ResumeButtons } from './resume-buttons';
import { useProjectSteps } from './use-project-steps';

// A long name gets a smaller size, so it stays on the screen in one piece.
const NAME_SIZES = [
  { longest: 8, size: 'text-[clamp(50px,13.5vw,230px)]' },
  { longest: 12, size: 'text-[clamp(46px,10.5vw,180px)]' },
  { longest: Infinity, size: 'text-[clamp(40px,7.6vw,132px)]' },
];

type ProjectScreenProps = { project: ProjectSummary; projects: ProjectSummary[]; waiting: number };

export function ProjectScreen({ project, projects, waiting }: ProjectScreenProps) {
  const { t, i18n } = useTranslation();
  const titles = projects.map((entry) => entry.title);
  const current = titles.indexOf(project.title);
  const step = useProjectSteps(titles, current);
  const text = project.resume ?? project.about;
  const nameSize = NAME_SIZES.find((entry) => project.title.length <= entry.longest)?.size;
  const search = { project: project.title };
  return (
    <>
      <Scene>
        <h1 className={cn('m-0 -ml-[0.05em] leading-[0.95] font-extrabold tracking-[-0.075em]', nameSize)}>{project.title}</h1>
        {project.lastSeen ? (
          <p className="m-0 mt-7 text-lg font-semibold text-muted">{t('project.lastSeen', { when: formatMoment(project.lastSeen, i18n.language) })}</p>
        ) : null}
        <Link
          to="/record"
          search={{ path: project.notePath }}
          className="mt-3 max-w-[24em] text-[clamp(19px,1.9vw,29px)] leading-[1.35] font-medium wrap-anywhere text-ink no-underline"
        >
          {text ? toPlainText(text) : t('projects.noResume')}
        </Link>
        <ResumeButtons project={project} />
      </Scene>
      <footer className="pointer-events-auto flex shrink-0 flex-wrap items-center gap-x-[34px] px-10 pb-[26px] text-lg max-md:gap-x-[22px] max-md:px-4 max-md:text-base">
        <Link to={HOME} search={{ ...search, view: 'tasks' }} className={WORD}>
          {project.openTasks > 0 ? t('project.tasks', { count: project.openTasks }) : t('project.addTask')}
        </Link>
        <Link to={HOME} search={{ ...search, view: 'notes' }} className={WORD}>
          {t('projects.notes', { number: project.notes })}
        </Link>
        {waiting > 0 ? (
          <Link to={APPROVALS} className={WORD}>
            {t('project.waiting', { count: waiting })}
          </Link>
        ) : null}
        <Link to="/projects" className={cn(WORD, 'ml-auto')}>
          {t('project.all')}
        </Link>
      </footer>
      {projects.length > 1 ? (
        <button
          type="button"
          onClick={() => step(1)}
          className="pointer-events-auto absolute right-10 bottom-[84px] cursor-pointer border-0 bg-transparent p-0 text-right text-2xl font-bold text-ink opacity-65 hover:opacity-100 max-md:static max-md:px-4 max-md:pb-5 max-md:text-left"
        >
          {titles[(current + 1) % titles.length]}
          <span className="block text-[15px] font-semibold">{`${current + 1} / ${titles.length}`}</span>
        </button>
      ) : null}
    </>
  );
}
