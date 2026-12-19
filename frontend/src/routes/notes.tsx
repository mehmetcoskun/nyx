import { createFileRoute } from '@tanstack/react-router';
import { NotesPage } from '@/features/notes/notes-page';

type NotesSearch = { query?: string; path?: string };

function readText(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export const Route = createFileRoute('/notes')({
  validateSearch: (search: Record<string, unknown>): NotesSearch => ({ query: readText(search['query']), path: readText(search['path']) }),
  component: function NotesRoute() {
    const { query, path } = Route.useSearch();
    return <NotesPage query={query ?? ''} path={path ?? null} />;
  },
});
