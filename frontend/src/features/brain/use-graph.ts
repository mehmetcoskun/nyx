import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { MemoryGraph } from '@/lib/api-types';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

export function useGraph() {
  return useQuery({ queryKey: QUERY_KEYS.graph, queryFn: () => apiGet<MemoryGraph>('/api/graph'), refetchInterval: REFRESH_MS });
}
