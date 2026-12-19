import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import type { Brand } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export type StudioAction =
  | { action: 'image'; prompt: string; format: string; count: number }
  | { action: 'cover'; title: string; subtitle: string; idea: string; format: string; count: number }
  | { action: 'scene'; description: string; from: string }
  | { action: 'brand'; brand: Brand };

function run(request: StudioAction): Promise<unknown> {
  if (request.action === 'brand') return apiSend('PUT', '/api/brand', request.brand);
  const { action, ...body } = request;
  return apiSend('POST', `/api/studio/${action}`, body);
}

// Making pictures takes a while; the gallery refreshes once the files are on disk.
export function useStudioAction() {
  const client = useQueryClient();
  return useMutation({ mutationFn: run, onSuccess: () => void client.invalidateQueries({ queryKey: QUERY_KEYS.studio }) });
}
