import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { CheckResult } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useStatus() {
  return useQuery({ queryKey: QUERY_KEYS.status, queryFn: () => apiGet<CheckResult[]>('/api/status') });
}
