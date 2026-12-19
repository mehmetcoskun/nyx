import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import type { NoteDetail } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useNote(path: string | null) {
  return useQuery({
    queryKey: [...QUERY_KEYS.note, path],
    queryFn: () => apiGet<NoteDetail>(API_PATHS.note, { path: path ?? '' }),
    enabled: path !== null,
  });
}
