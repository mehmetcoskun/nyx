import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { apiSend } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useDeleteNote() {
  const client = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (path: string) => apiSend<unknown>('POST', `${API_PATHS.note}/delete`, { path }),
    onSuccess: () => {
      void navigate({ to: '/notes', search: (previous) => ({ ...previous, path: undefined }) });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.notes });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.overview });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.graph });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.evidence });
    },
  });
}
