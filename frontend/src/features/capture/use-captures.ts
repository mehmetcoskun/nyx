import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import type { CaptureList } from '@/lib/api-types';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

const READING_REFRESH_MS = 2000;

// While a page is being read the list asks again every few seconds, so the summary appears on its own.
export function useCaptures() {
  return useQuery({
    queryKey: QUERY_KEYS.captures,
    queryFn: () => apiGet<CaptureList>(API_PATHS.captures),
    refetchInterval: (query) => (query.state.data?.captures.some((capture) => capture.status === 'working') ? READING_REFRESH_MS : REFRESH_MS),
  });
}
