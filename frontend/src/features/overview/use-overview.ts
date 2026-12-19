import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { Overview } from '@/lib/api-types';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

export function useOverview() {
  return useQuery({ queryKey: QUERY_KEYS.overview, queryFn: () => apiGet<Overview>('/api/overview'), refetchInterval: REFRESH_MS });
}
