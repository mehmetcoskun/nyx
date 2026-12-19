import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import type { VideoPlan } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

type VideoAction =
  { action: 'plan'; topic: string; scenes: number; format: string } | { action: 'save'; plan: VideoPlan } | { action: 'render'; plan: VideoPlan };

// Rendering saves the edited plan first, so what is on screen is what gets made.
async function run(request: VideoAction): Promise<VideoPlan | null> {
  if (request.action === 'plan')
    return apiSend<VideoPlan>('POST', API_PATHS.videoPlan, { topic: request.topic, scenes: request.scenes, format: request.format });
  const saved = await apiSend<VideoPlan>('PUT', API_PATHS.videoPlan, request.plan);
  if (request.action === 'render') await apiSend('POST', '/api/studio/video', { path: saved.path });
  return saved;
}

export function useVideoAction() {
  const client = useQueryClient();
  return useMutation({ mutationFn: run, onSuccess: () => void client.invalidateQueries({ queryKey: QUERY_KEYS.studio }) });
}
