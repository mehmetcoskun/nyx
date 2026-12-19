import { useTranslation } from 'react-i18next';

const CLIENTS = [
  { name: 'claude', swatch: 'bg-claude' },
  { name: 'codex', swatch: 'bg-codex' },
] as const;

export function ClientLegend() {
  const { t } = useTranslation();
  return (
    <span className="flex gap-3.5 text-[11px] font-normal text-ink-soft">
      {CLIENTS.map((client) => (
        <span key={client.name} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-[3px] ${client.swatch}`} />
          {t(`clients.${client.name}`)}
        </span>
      ))}
    </span>
  );
}
