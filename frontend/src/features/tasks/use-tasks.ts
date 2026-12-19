import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import type { Task } from '@/lib/api-types';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

export function useTasks() {
  return useQuery({ queryKey: QUERY_KEYS.tasks, queryFn: () => apiGet<Task[]>(API_PATHS.tasks), refetchInterval: REFRESH_MS });
}
