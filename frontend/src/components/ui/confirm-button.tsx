import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './button';

type ConfirmButtonProps = { label: string; isBusy: boolean; onConfirm: () => void };

// Asks once inline instead of a browser dialog, so a stray click never deletes anything.
export function ConfirmButton({ label, isBusy, onConfirm }: ConfirmButtonProps) {
  const { t } = useTranslation();
  const [isAsking, setIsAsking] = useState(false);
  if (!isAsking)
    return (
      <Button variant="secondary" disabled={isBusy} onClick={() => setIsAsking(true)}>
        {label}
      </Button>
    );
  return (
    <span className="flex items-center gap-1.5 text-[13px]">
      <span className="text-muted">{t('confirm.question')}</span>
      <Button
        disabled={isBusy}
        onClick={() => {
          setIsAsking(false);
          onConfirm();
        }}
      >
        {t('confirm.yes')}
      </Button>
      <Button variant="secondary" onClick={() => setIsAsking(false)}>
        {t('confirm.no')}
      </Button>
    </span>
  );
}
