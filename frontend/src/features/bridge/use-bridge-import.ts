import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiSend } from '@/lib/api-client';
import type { NoteBlock } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

type BridgeStep = { step: 'preview' | 'import'; text: string };
type BridgeResult = { blocks?: NoteBlock[]; saved?: number };

// Previewing only parses; importing writes the notes, which then wait on Kontrol for approval.
export function useBridgeImport() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ step, text }: BridgeStep) => apiSend<BridgeResult>('POST', `/api/bridge/${step}`, { text }),
    onSuccess: (_result, { step }) => {
      if (step !== 'import') return;
      void client.invalidateQueries({ queryKey: QUERY_KEYS.overview });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.notes });
      void client.invalidateQueries({ queryKey: QUERY_KEYS.bridge });
    },
  });
}
