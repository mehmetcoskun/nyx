import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import { QUERY_KEYS } from '@/lib/query-keys';

type TaskChange = { action: 'add'; title: string; project: string } | { action: 'status'; id: string; isOpen: boolean };

export function useTaskChanges() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ action, ...body }: TaskChange) => apiSend<unknown>('POST', action === 'add' ? API_PATHS.tasks : `${API_PATHS.tasks}/status`, body),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: QUERY_KEYS.tasks });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.overview });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.graph });
    },
  });
}
