import { createFileRoute } from '@tanstack/react-router';
import { ApprovalsPage } from '@/features/queue/approvals-page';
import { readSearchText } from '@/lib/read-search';

export const Route = createFileRoute('/approvals')({
  validateSearch: (search: Record<string, unknown>): { id?: string } => ({ id: readSearchText(search['id']) }),
  component: function ApprovalsRoute() {
    const { id } = Route.useSearch();
    return <ApprovalsPage id={id ?? null} />;
  },
});
