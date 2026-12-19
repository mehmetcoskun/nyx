import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { Evidence } from '@/lib/api-types';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

export function useEvidence() {
  return useQuery({ queryKey: QUERY_KEYS.evidence, queryFn: () => apiGet<Evidence>('/api/evidence'), refetchInterval: REFRESH_MS });
}
