import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { UsageReport } from '@/lib/api-types';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

export function useUsage(days: number, client: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.usage, days, client],
    queryFn: () => apiGet<UsageReport>('/api/usage', { days: String(days), client }),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  });
}
