import { createFileRoute } from '@tanstack/react-router';
import { STUDIO_KINDS, StudioPage, type StudioKind } from '@/features/studio/studio-page';

type StudioSearch = { kind?: StudioKind };

export const Route = createFileRoute('/studio')({
  validateSearch: (search: Record<string, unknown>): StudioSearch => ({ kind: STUDIO_KINDS.find((kind) => kind === search['kind']) }),
  component: function StudioRoute() {
    const { kind } = Route.useSearch();
    return <StudioPage kind={kind ?? 'image'} />;
  },
});
