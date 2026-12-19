import { useCaptures } from '@/features/capture/use-captures';
import { AnswerPanel } from './answer-panel';
import { PackPanel } from './pack-panel';

export function BridgePage() {
  const captures = useCaptures();
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-2.5 p-3.5">
      <PackPanel projects={captures.data?.projects ?? []} />
      <AnswerPanel />
    </div>
  );
}
