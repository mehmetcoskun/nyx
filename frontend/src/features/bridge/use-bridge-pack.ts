import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { BridgePack } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useBridgePack(project: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.bridge, project],
    queryFn: () => apiGet<BridgePack>('/api/bridge', { project }),
    placeholderData: keepPreviousData,
  });
}
