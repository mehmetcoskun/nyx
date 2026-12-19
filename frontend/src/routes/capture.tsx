import { createFileRoute } from '@tanstack/react-router';
import { CAPTURE_FILTERS, CapturePage, type CaptureFilter } from '@/features/capture/capture-page';

type CaptureSearch = { filter?: CaptureFilter; id?: string };

function readFilter(value: unknown): CaptureFilter | undefined {
  return CAPTURE_FILTERS.find((filter) => filter === value);
}

export const Route = createFileRoute('/capture')({
  validateSearch: (search: Record<string, unknown>): CaptureSearch => ({
    filter: readFilter(search['filter']),
    id: typeof search['id'] === 'string' && search['id'].length > 0 ? search['id'] : undefined,
  }),
  component: function CaptureRoute() {
    const { filter, id } = Route.useSearch();
    return <CapturePage filter={filter ?? 'all'} id={id ?? null} />;
  },
});
