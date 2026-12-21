import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ConfirmButton } from '@/components/ui/confirm-button';
import { Message } from '@/components/ui/message';
import type { Creation } from '@/lib/api-types';
import { formatMoment } from '@/lib/time';
import { useDeleteCreation } from './use-delete-creation';

function mediaUrl(path: string): string {
  return `/api/media?${new URLSearchParams({ path }).toString()}`;
}

function Preview({ path }: { path: string }) {
  if (path.endsWith('.mp4')) return <video src={mediaUrl(path)} controls className="aspect-video w-full rounded-md bg-ink object-contain" />;
  if (path.endsWith('.html'))
    return <iframe src={mediaUrl(path)} title={path} sandbox="allow-scripts" className="aspect-video w-full rounded-md border border-line bg-ink" />;
  return (
    <a href={mediaUrl(path)} target="_blank" rel="noreferrer" className="block">
      <img src={mediaUrl(path)} alt="" loading="lazy" className="max-h-64 w-full rounded-md bg-subtle object-contain" />
    </a>
  );
}

export function Gallery({ creations }: { creations: Creation[] }) {
  const { t, i18n } = useTranslation();
  const remove = useDeleteCreation();
  if (creations.length === 0) return <Message>{t('studio.empty')}</Message>;
  return (
    <div className="flex flex-col">
      {remove.error ? <p className="px-3.5 pt-2 text-xs text-fail">{remove.error.message}</p> : null}
      {creations.map((creation) => (
        <section key={creation.id} className="border-b border-line-soft px-3.5 py-3">
          <div className="mb-2 flex items-baseline gap-2">
            <span className="truncate font-medium">{creation.title}</span>
            {creation.kind === 'video' && creation.prompt ? (
              <Link to="/studio" search={{ kind: 'video', plan: creation.prompt }} className="shrink-0 text-[11px] text-accent-ink hover:underline">
                {t('studio.openPlan')}
              </Link>
            ) : null}
            <span className="ml-auto shrink-0 text-[11px] text-muted">{formatMoment(creation.at, i18n.language)}</span>
            <ConfirmButton label={t('studio.delete')} isBusy={remove.isPending} onConfirm={() => remove.mutate(creation.id)} />
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2">
            {creation.files.map((file) => (
              <Preview key={file} path={file} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
