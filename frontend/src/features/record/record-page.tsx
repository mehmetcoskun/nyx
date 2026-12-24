import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { PillButton } from '@/components/ui/pill-button';
import { SceneTitle } from '@/components/ui/scene-title';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { PILL, PILL_VARIANTS } from '@/components/ui/styles';
import { useGraph } from '@/features/brain/use-graph';
import { useNote } from '@/features/notes/use-note';
import { useGoBack } from '@/hooks/use-go-back';
import { cn } from '@/lib/class-names';
import { toPlainText } from '@/lib/plain-text';
import { formatDay } from '@/lib/time';
import { linkedNotes } from './linked-notes';

const PILL_LINK = cn(PILL, PILL_VARIANTS.glass);

export function RecordPage({ path }: { path: string | null }) {
  const { t, i18n } = useTranslation();
  const goBack = useGoBack();
  const note = useNote(path);
  const graph = useGraph().data;
  if (path === null) {
    return (
      <Scene>
        <Message>{t('notes.empty')}</Message>
      </Scene>
    );
  }
  return (
    <Scene>
      {note.error ? <ErrorMessage error={note.error} /> : null}
      {note.isPending ? (
        <div className="w-[min(50vw,620px)]">
          <SkeletonLines />
        </div>
      ) : null}
      {note.data ? (
        <>
          <p className="m-0 mb-3.5 text-lg font-semibold text-muted">
            {[t(`noteTypes.${note.data.type}`, note.data.type), note.data.project ?? t('notes.general'), formatDay(note.data.updated, i18n.language)].join(
              ', ',
            )}
          </p>
          <SceneTitle>{note.data.title}</SceneTitle>
          <div className="mt-7 max-h-[42vh] min-h-0 max-w-[34em] shrink-0 [scrollbar-width:thin] overflow-y-auto pr-4 text-[clamp(17px,1.45vw,21px)] leading-normal font-medium wrap-anywhere whitespace-pre-line">
            {toPlainText(note.data.body)}
          </div>
        </>
      ) : null}
      <div className="mt-9 flex max-w-[60vw] flex-wrap gap-3 max-md:max-w-full">
        <PillButton onClick={goBack}>{t('nav.back')}</PillButton>
        <Link to="/notes" search={{ path }} className={PILL_LINK}>
          {t('record.edit')}
        </Link>
        {linkedNotes(graph, path).map((linked) => (
          <Link key={linked.id} to="/record" search={{ path: linked.id }} className={PILL_LINK}>
            <span className="truncate">{linked.title}</span>
          </Link>
        ))}
      </div>
    </Scene>
  );
}
