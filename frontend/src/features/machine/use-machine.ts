import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import type { MachineReport } from '@/lib/api-types';
import { QUERY_KEYS } from '@/lib/query-keys';

const LIVE_MS = 2000;

// Asked only while the page is open and in view, so measuring stops with it.
export function useMachine() {
  return useQuery({ queryKey: QUERY_KEYS.machine, queryFn: () => apiGet<MachineReport>('/api/machine'), refetchInterval: LIVE_MS, staleTime: 0 });
}
