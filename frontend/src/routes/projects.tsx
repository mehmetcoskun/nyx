import { createFileRoute } from '@tanstack/react-router';
import { ProjectNames } from '@/features/project/project-names';

export const Route = createFileRoute('/projects')({ component: ProjectNames });
