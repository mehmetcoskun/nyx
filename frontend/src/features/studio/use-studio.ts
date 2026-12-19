import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { StudioState } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useStudio() {
  return useQuery({ queryKey: QUERY_KEYS.studio, queryFn: () => apiGet<StudioState>('/api/studio') });
}
