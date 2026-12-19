import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { Panel } from '@/components/ui/panel';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { FIELD } from '@/components/ui/styles';
import { formatCompact } from '@/lib/format-number';
import { useBridgePack } from './use-bridge-pack';

const FILE_TYPE = 'text/markdown';

function download(text: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: FILE_TYPE }));
  link.download = 'nyx.md';
  link.click();
  URL.revokeObjectURL(link.href);
}

export function PackPanel({ projects }: { projects: string[] }) {
  const { t, i18n } = useTranslation();
  const [project, setProject] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const pack = useBridgePack(project);
  const copy = (text: string) => void navigator.clipboard.writeText(text).then(() => setIsCopied(true));
  const size = pack.data ? t('bridge.packSize', { notes: pack.data.included, size: formatCompact(pack.data.chars, i18n.language) }) : null;

  return (
    <Panel title={t('bridge.packTitle')} aside={size}>
      <div className="flex h-full flex-col">
        <div className="flex items-end gap-2 border-b border-line-soft px-3.5 py-2.5">
          <label className="flex w-56 flex-col gap-1">
            <span className="text-[11px] text-muted">{t('capture.project')}</span>
            <select value={project} onChange={(event) => setProject(event.target.value)} className={FIELD}>
              <option value="">{t('bridge.allProjects')}</option>
              {projects.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
          </label>
          <Button disabled={!pack.data} onClick={() => pack.data && download(pack.data.text)}>
            {t('bridge.download')}
          </Button>
          <Button variant="secondary" disabled={!pack.data} onClick={() => pack.data && copy(pack.data.text)}>
            {isCopied ? t('bridge.copied') : t('bridge.copy')}
          </Button>
          <span className="ml-auto max-w-[45%] text-right text-[11px] leading-snug text-muted">{t('bridge.packHint')}</span>
        </div>
        {pack.error ? <ErrorMessage error={pack.error} /> : null}
        {pack.data && pack.data.left > 0 ? <p className="m-0 px-3.5 pt-2 text-xs text-ink-soft">{t('bridge.left', { number: pack.data.left })}</p> : null}
        {pack.data ? (
          <pre className="m-0 min-h-0 flex-1 overflow-auto px-3.5 py-3 font-mono text-[11.5px] leading-relaxed whitespace-pre-wrap text-ink-soft">
            {pack.data.text}
          </pre>
        ) : (
          <SkeletonLines size="long" />
        )}
      </div>
    </Panel>
  );
}
