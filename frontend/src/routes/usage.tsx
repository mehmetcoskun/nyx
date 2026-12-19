import { createFileRoute } from '@tanstack/react-router';
import { USAGE_CLIENTS, USAGE_RANGES, UsagePage } from '@/features/usage/usage-page';

const DEFAULT_RANGE = 7;

export const Route = createFileRoute('/usage')({
  validateSearch: (search: Record<string, unknown>) => ({
    days: USAGE_RANGES.find((value) => value === Number(search['days'])) ?? DEFAULT_RANGE,
    client: USAGE_CLIENTS.find((value) => value === search['client']) ?? 'all',
  }),
  component: function UsageRoute() {
    const { days, client } = Route.useSearch();
    return <UsagePage days={days} client={client} />;
  },
});
