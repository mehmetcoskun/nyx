import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { SessionRecord } from '@/lib/api-types';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

export function useSessions() {
  return useQuery({ queryKey: QUERY_KEYS.sessions, queryFn: () => apiGet<SessionRecord[]>('/api/sessions'), refetchInterval: REFRESH_MS });
}
