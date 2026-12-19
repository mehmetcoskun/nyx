import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import type { VideoPlan } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useVideoPlan(path: string | null) {
  return useQuery({
    queryKey: [...QUERY_KEYS.studio, 'plan', path],
    queryFn: () => apiGet<VideoPlan>(API_PATHS.videoPlan, { path: path ?? '' }),
    enabled: path !== null,
  });
}
