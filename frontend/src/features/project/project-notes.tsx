import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { ErrorMessage } from '@/components/ui/error-message';
import { Message } from '@/components/ui/message';
import { PillButton } from '@/components/ui/pill-button';
import { SceneTitle } from '@/components/ui/scene-title';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { projectNotes } from '@/features/brain/project-notes';
import { useGraph } from '@/features/brain/use-graph';
import { useGoBack } from '@/hooks/use-go-back';
import { formatDay } from '@/lib/time';
import { ROW_LIST } from './row-styles';

export function ProjectNotes({ project }: { project: string }) {
  const { t, i18n } = useTranslation();
  const goBack = useGoBack();
  const graph = useGraph();
  const notes = projectNotes(graph.data, project);
  return (
    <Scene>
      <SceneTitle>{t('project.notesTitle')}</SceneTitle>
      <div className={ROW_LIST}>
        {graph.error ? <ErrorMessage error={graph.error} /> : null}
        {graph.isPending ? <SkeletonLines /> : null}
        {graph.data && notes.length === 0 ? <Message>{t('project.noNotes')}</Message> : null}
        {notes.map((note) => (
          <Link
            key={note.id}
            to="/record"
            search={{ path: note.id }}
            className="flex min-h-[60px] items-center gap-5 border-b border-line text-ink no-underline hover:bg-white/5"
          >
            <span className="w-20 shrink-0 text-sm text-muted">{t(`noteTypes.${note.kind}`, note.kind)}</span>
            <span className="min-w-0 flex-1 truncate text-xl font-semibold">{note.title}</span>
            <span className="shrink-0 text-sm text-muted">{formatDay(note.updated, i18n.language)}</span>
          </Link>
        ))}
      </div>
      <PillButton onClick={goBack} className="mt-5 shrink-0">
        {t('nav.back')}
      </PillButton>
    </Scene>
  );
}
