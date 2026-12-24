import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import { FIELD } from '@/components/ui/styles';
import type { QueueItem } from '@/lib/api-types';

export type Draft = { title: string; body: string };

const BODY_ROWS = 5;

type QueueEditorProps = { item: QueueItem | null; draft: Draft; onChange: (draft: Draft) => void };

export function QueueEditor({ item, draft, onChange }: QueueEditorProps) {
  const { t } = useTranslation();
  if (!item) return <Message>{t('editor.pick')}</Message>;
  return (
    <div className="flex flex-col gap-2.5 p-3.5">
      <div className="text-base font-semibold">{item.title}</div>
      <p className="m-0 rounded-lg border border-line-soft bg-subtle px-2.5 py-2 text-[13px] leading-relaxed text-ink-soft">
        {t(`queue.reasons.${item.kind}`)}
      </p>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">{t('editor.title')}</span>
        <input value={draft.title} onChange={(event) => onChange({ ...draft, title: event.target.value })} className={FIELD} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-muted">{t('editor.body')}</span>
        <textarea
          value={draft.body}
          onChange={(event) => onChange({ ...draft, body: event.target.value })}
          rows={BODY_ROWS}
          className={`${FIELD} resize-y leading-normal`}
        />
      </label>
      <div className="font-mono text-xs text-muted">{t('editor.target', { type: t(`noteTypes.${item.target}`, item.target) })}</div>
    </div>
  );
}
