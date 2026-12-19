import { createFileRoute } from '@tanstack/react-router';
import { STUDIO_KINDS, StudioPage, type StudioKind } from '@/features/studio/studio-page';

type StudioSearch = { kind?: StudioKind; plan?: string };

export const Route = createFileRoute('/studio')({
  validateSearch: (search: Record<string, unknown>): StudioSearch => ({
    kind: STUDIO_KINDS.find((kind) => kind === search['kind']),
    plan: typeof search['plan'] === 'string' && search['plan'].length > 0 ? search['plan'] : undefined,
  }),
  component: function StudioRoute() {
    const { kind, plan } = Route.useSearch();
    return <StudioPage kind={kind ?? 'image'} plan={plan ?? null} />;
  },
});
