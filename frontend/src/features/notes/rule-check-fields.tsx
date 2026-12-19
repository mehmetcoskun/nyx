import { useTranslation } from 'react-i18next';
import { FIELD } from '@/components/ui/styles';
import { cn } from '@/lib/class-names';

const CHECK_SCOPES = ['any', 'command', 'file', 'content'] as const;

type RuleCheckFieldsProps = { forbid: string; forbidIn: string; onChange: (forbid: string, forbidIn: string) => void };

// Only rules have a check: a pattern the evidence checker looks for in what the agent did.
export function RuleCheckFields({ forbid, forbidIn, onChange }: RuleCheckFieldsProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-line-soft bg-subtle p-2.5">
      <div className="flex gap-2">
        <label className="flex flex-1 flex-col gap-1">
          <span className="text-[11px] text-muted">{t('evidence.pattern')}</span>
          <input
            value={forbid}
            onChange={(event) => onChange(event.target.value, forbidIn)}
            placeholder={t('evidence.patternHint')}
            className={cn(FIELD, 'font-mono')}
          />
        </label>
        <label className="flex w-40 flex-col gap-1">
          <span className="text-[11px] text-muted">{t('evidence.scope')}</span>
          <select value={forbidIn} onChange={(event) => onChange(forbid, event.target.value)} className={FIELD}>
            {CHECK_SCOPES.map((scope) => (
              <option key={scope} value={scope}>
                {t(`evidence.scopes.${scope}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <span className="text-[11px] leading-snug text-muted">{t('evidence.explain')}</span>
    </div>
  );
}
