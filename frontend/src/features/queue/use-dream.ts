import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import type { DreamResult } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export function useDream() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => apiSend<DreamResult>('POST', '/api/dream', {}),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: QUERY_KEYS.overview });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.graph });
    },
  });
}
