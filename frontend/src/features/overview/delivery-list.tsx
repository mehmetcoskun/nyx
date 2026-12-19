import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import { TypeTag } from '@/components/ui/type-tag';
import type { LastDelivery } from '@/lib/api-types';

export function DeliveryList({ delivery }: { delivery: LastDelivery | null }) {
  const { t } = useTranslation();
  if (!delivery) return <Message>{t('delivery.empty')}</Message>;
  return (
    <div className="flex h-full flex-col gap-2 px-3.5 py-2.5">
      <div className="truncate font-mono text-[11px] text-muted">› {delivery.prompt}</div>
      {delivery.notes.length === 0 ? <p className="m-0 text-xs text-muted">{t('delivery.none')}</p> : null}
      {delivery.notes.map((note) => (
        <div key={note.path} className="flex items-start gap-2 text-xs leading-snug">
          <TypeTag type={note.type} />
          <span>
            <b className="font-semibold">{note.title}</b>
            {note.excerpt ? ` · ${note.excerpt}` : null}
          </span>
        </div>
      ))}
      {delivery.skipped.length > 0 ? (
        <div className="mt-auto text-[11px] text-muted">{t('delivery.skipped', { titles: delivery.skipped.map((note) => note.title).join(', ') })}</div>
      ) : null}
    </div>
  );
}
