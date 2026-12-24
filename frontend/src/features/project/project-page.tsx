import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { ErrorMessage } from '@/components/ui/error-message';
import { Skeleton } from '@/components/ui/skeleton';
import { useOverview } from '@/features/overview/use-overview';
import { ProjectNotes } from './project-notes';
import { ProjectScreen } from './project-screen';
import { ProjectTasks } from './project-tasks';

export const PROJECT_VIEWS = ['tasks', 'notes'] as const;
export type ProjectView = (typeof PROJECT_VIEWS)[number];

const VIEWS = { tasks: ProjectTasks, notes: ProjectNotes };

export function ProjectPage({ title, view }: { title: string | null; view: ProjectView | null }) {
  const { t } = useTranslation();
  const overview = useOverview();
  if (overview.error) {
    return (
      <Scene>
        <ErrorMessage error={overview.error} />
      </Scene>
    );
  }
  if (!overview.data) {
    return (
      <Scene>
        <Skeleton className="h-[clamp(60px,11vw,190px)] w-[min(60vw,900px)]" />
        <Skeleton className="mt-8 h-24 w-[min(50vw,620px)]" />
      </Scene>
    );
  }
  const { projects, queue } = overview.data;
  const project = projects.find((entry) => entry.title === title) ?? projects[0];
  if (!project) {
    return (
      <Scene>
        <p className="m-0 max-w-[24em] text-2xl font-medium">{t('projects.empty')}</p>
      </Scene>
    );
  }
  if (view) {
    const View = VIEWS[view];
    return <View project={project.title} />;
  }
  return <ProjectScreen key={project.path} project={project} projects={projects} waiting={queue.length} />;
}
