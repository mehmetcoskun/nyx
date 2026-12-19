import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { NoteRow } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useNotes(search: string) {
  return useQuery({
    queryKey: [...QUERY_KEYS.notes, search],
    queryFn: () => apiGet<NoteRow[]>('/api/notes', { query: search }),
    placeholderData: keepPreviousData,
  });
}
