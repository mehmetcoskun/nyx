import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { FIELD } from '@/components/ui/styles';
import type { Capture } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { CaptureStatusChip } from './capture-status-chip';
import type { CaptureDraft } from './use-capture-actions';

const BODY_ROWS = 10;

type CaptureEditorProps = {
  capture: Capture;
  isBusy: boolean;
  onApprove: (draft: CaptureDraft) => void;
  onSave: (draft: CaptureDraft) => void;
  onDismiss: () => void;
  onRetry: () => void;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-1 flex-col gap-1">
      <span className="text-[11px] text-muted">{label}</span>
      {children}
    </label>
  );
}

export function CaptureEditor({ capture, isBusy, onApprove, onSave, onDismiss, onRetry }: CaptureEditorProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<CaptureDraft>({ title: capture.title, body: capture.body, tags: capture.tags, project: capture.project ?? '' });
  const change = (key: keyof CaptureDraft, value: string) => setDraft({ ...draft, [key]: value });
  const isReady = capture.status === 'ready';
  const note = capture.error ? t('capture.notes.failed', { error: capture.error }) : t(`capture.notes.${capture.status}`);

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto px-3.5 py-3">
        <div className="flex items-center gap-2">
          <CaptureStatusChip status={capture.status} />
          {capture.url ? (
            <a href={capture.url} target="_blank" rel="noreferrer" className="truncate text-xs text-accent">
              {capture.url}
            </a>
          ) : null}
        </div>
        <Field label={t('editor.title')}>
          <input value={draft.title} onChange={(event) => change('title', event.target.value)} className={cn(FIELD, 'text-[15px] font-semibold')} />
        </Field>
        <Field label={t(`capture.bodyLabels.${capture.type === 'link' ? 'link' : 'other'}`)}>
          <textarea
            value={draft.body}
            onChange={(event) => change('body', event.target.value)}
            rows={BODY_ROWS}
            className={cn(FIELD, 'resize-y leading-normal')}
          />
        </Field>
        <div className="flex gap-2.5">
          <Field label={t('capture.tags')}>
            <input value={draft.tags} onChange={(event) => change('tags', event.target.value)} placeholder={t('capture.tagsHint')} className={FIELD} />
          </Field>
          <Field label={t('capture.project')}>
            <input value={draft.project} onChange={(event) => change('project', event.target.value)} className={FIELD} />
          </Field>
        </div>
        <p className="m-0 rounded-lg border border-line-soft bg-subtle px-2.5 py-2 text-xs leading-relaxed text-ink-soft">{note}</p>
      </div>
      <div className="flex items-center gap-2 border-t border-line-soft px-3.5 py-2.5">
        {isReady ? (
          <Button disabled={isBusy || draft.body.trim().length === 0} onClick={() => onApprove(draft)}>
            {t('capture.approve')}
          </Button>
        ) : null}
        {capture.status === 'failed' || capture.status === 'waiting' ? (
          <Button disabled={isBusy} onClick={onRetry}>
            {t('capture.retry')}
          </Button>
        ) : null}
        <Button variant="secondary" disabled={isBusy} onClick={() => onSave(draft)}>
          {t('capture.save')}
        </Button>
        <Button variant="secondary" disabled={isBusy} onClick={onDismiss}>
          {t('capture.dismiss')}
        </Button>
        <span className="ml-auto truncate font-mono text-[11px] text-muted">{capture.file ?? capture.id}</span>
      </div>
    </div>
  );
}
