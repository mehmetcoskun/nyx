import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useUndoDecision() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => apiSend<{ id: string }>('POST', '/api/queue/undo', {}),
    onSuccess: () => {
      for (const queryKey of [QUERY_KEYS.overview, QUERY_KEYS.graph, QUERY_KEYS.notes]) void client.invalidateQueries({ queryKey });
    },
  });
}
