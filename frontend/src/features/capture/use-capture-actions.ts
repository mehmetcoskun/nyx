import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend, apiUpload } from '@/lib/api-client';
import { API_PATHS } from '@/lib/api-paths';
import type { Capture } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

export type CaptureDraft = { title: string; body: string; tags: string; project: string };

type CaptureAction =
  | { action: 'create'; input: string; project: string }
  | { action: 'upload'; file: File; project: string }
  | { action: 'save'; id: string; draft: CaptureDraft }
  | { action: 'approve'; id: string; draft: CaptureDraft }
  | { action: 'dismiss'; id: string }
  | { action: 'retry'; id: string };

function run(request: CaptureAction): Promise<unknown> {
  switch (request.action) {
    case 'create':
      return apiSend<Capture>('POST', API_PATHS.captures, { input: request.input, project: request.project });
    case 'upload': {
      const form = new FormData();
      form.set('file', request.file);
      form.set('project', request.project);
      return apiUpload<Capture>(`${API_PATHS.captures}/upload`, form);
    }
    case 'save':
      return apiSend<Capture>('PUT', API_PATHS.captures, { id: request.id, ...request.draft });
    case 'approve':
      return apiSend<unknown>('POST', '/api/queue/approve', { id: request.id, ...request.draft });
    case 'dismiss':
      return apiSend<unknown>('POST', '/api/queue/dismiss', { id: request.id });
    case 'retry':
      return apiSend<unknown>('POST', `${API_PATHS.captures}/retry`, { id: request.id });
  }
}

// Every action can change the capture list, the approval queue on Kontrol and the notes, so all three are refreshed.
export function useCaptureActions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: QUERY_KEYS.captures });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.overview });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.notes });
    },
  });
}
