import { createFileRoute } from '@tanstack/react-router';
import { NotesPage } from '@/features/notes/notes-page';
import { readSearchText } from '@/lib/read-search';

type NotesSearch = { query?: string; path?: string };

export const Route = createFileRoute('/notes')({
  validateSearch: (search: Record<string, unknown>): NotesSearch => ({ query: readSearchText(search['query']), path: readSearchText(search['path']) }),
  component: function NotesRoute() {
    const { query, path } = Route.useSearch();
    return <NotesPage query={query ?? ''} path={path ?? null} />;
  },
});
