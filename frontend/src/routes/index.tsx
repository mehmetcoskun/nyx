import { createFileRoute } from '@tanstack/react-router';
import { PROJECT_VIEWS, ProjectPage, type ProjectView } from '@/features/project/project-page';
import { readSearchText } from '@/lib/read-search';

type ProjectSearch = { project?: string; view?: ProjectView };

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): ProjectSearch => ({
    project: readSearchText(search['project']),
    view: PROJECT_VIEWS.find((view) => view === search['view']),
  }),
  component: function ProjectRoute() {
    const { project, view } = Route.useSearch();
    return <ProjectPage title={project ?? null} view={view ?? null} />;
  },
});
