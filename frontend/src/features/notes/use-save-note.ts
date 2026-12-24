import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import type { NoteDetail } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

type NoteEdit = { path: string; title: string; body: string; isPrivate: boolean; forbid?: string; forbidIn?: string };

export function useSaveNote() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (edit: NoteEdit) => apiSend<NoteDetail>('PUT', API_PATHS.note, edit),
    onSuccess: (note) => {
      client.setQueryData([...QUERY_KEYS.note, note.path], note);
      void client.invalidateQueries({ queryKey: QUERY_KEYS.notes });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.overview });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.graph });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.evidence });
    },
  });
}
