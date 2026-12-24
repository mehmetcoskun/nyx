import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';

type QueueAction = { action: 'approve'; id: string; title: string; body: string } | { action: 'dismiss'; id: string };

// Approving writes a note and dismissing moves one aside, so every list that shows notes is refreshed.
export function useQueueAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ action, ...body }: QueueAction) => apiSend<unknown>('POST', `/api/queue/${action}`, body),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: QUERY_KEYS.overview });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.graph });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.notes });
    },
  });
}
