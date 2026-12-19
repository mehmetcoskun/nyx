import { useTranslation } from 'react-i18next';

export function TypeTag({ type }: { type: string }) {
  const { t } = useTranslation();
  return (
    <span className="inline-block shrink-0 rounded border border-accent px-1.5 text-[10px] leading-4 font-semibold text-accent">
      {t(`noteTypes.${type}`, type)}
    </span>
  );
}
