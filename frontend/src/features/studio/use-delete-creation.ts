import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useDeleteCreation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiSend<unknown>('POST', '/api/studio/delete', { id }),
    onSuccess: () => void client.invalidateQueries({ queryKey: QUERY_KEYS.studio }),
  });
}
