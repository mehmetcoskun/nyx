import { createFileRoute } from '@tanstack/react-router';
import { RecordPage } from '@/features/record/record-page';
import { readSearchText } from '@/lib/read-search';

export const Route = createFileRoute('/record')({
  validateSearch: (search: Record<string, unknown>): { path?: string } => ({ path: readSearchText(search['path']) }),
  component: function RecordRoute() {
    const { path } = Route.useSearch();
    return <RecordPage path={path ?? null} />;
  },
});
