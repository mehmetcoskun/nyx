import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PillButton } from '@/components/ui/pill-button';
import { TITLE, TITLE_SIZES } from '@/components/ui/styles';
import type { QueueItem } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { KEPT_NOTE_KINDS } from './kept-note-kinds';

type ApprovalCardProps = { item: QueueItem; isBusy: boolean; onApprove: (title: string, body: string) => void; onDismiss: () => void };

const WRITER = 'field-sizing-content w-full resize-none border-0 bg-transparent p-0 font-[inherit] text-ink outline-none';

// Mounted again for every item, so the fields always start from the draft itself.
export function ApprovalCard({ item, isBusy, onApprove, onDismiss }: ApprovalCardProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(item.title);
  const [body, setBody] = useState(item.body);
  return (
    <>
      <h1 className="m-0 mb-3.5 text-lg font-semibold text-muted">{[t(`queue.kinds.${item.kind}`), item.project ?? t('notes.general')].join(', ')}</h1>
      <textarea
        value={title}
        onChange={(event) => setTitle(event.target.value.replaceAll('\n', ' '))}
        rows={1}
        aria-label={t('editor.title')}
        className={cn(WRITER, TITLE, TITLE_SIZES.long)}
      />
      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={2}
        aria-label={t('editor.body')}
        className={cn(WRITER, 'mt-6 max-h-[32vh] max-w-[27em] text-[clamp(18px,1.6vw,24px)] leading-[1.4] font-medium')}
      />
      <p className="m-0 mt-4 max-w-[36em] text-base text-muted">{t(`queue.reasons.${item.kind}`)}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <PillButton variant="solid" disabled={isBusy || title.trim().length === 0} onClick={() => onApprove(title, body)}>
          {t(`queue.approve.${item.kind}`)}
        </PillButton>
        <PillButton disabled={isBusy} onClick={onDismiss}>
          {t(KEPT_NOTE_KINDS.has(item.kind) ? 'queue.remove' : 'queue.dismiss')}
        </PillButton>
      </div>
    </>
  );
}
