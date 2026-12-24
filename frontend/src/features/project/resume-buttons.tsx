import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PillButton } from '@/components/ui/pill-button';
import { fireBrain } from '@/features/brain/brain-signal';
import { projectNotes } from '@/features/brain/project-notes';
import { useGraph } from '@/features/brain/use-graph';
import type { ProjectSummary } from '@/lib/api-types';
import { resumeCommand } from './resume-command';

const SHOWN_NOTES = 5;
const NOTICE_MS = 6000;

type Notice = { isCopied: boolean; command: string };

export function ResumeButtons({ project }: { project: ProjectSummary }) {
  const { t } = useTranslation();
  const graph = useGraph().data;
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  const { dir } = project;
  if (!dir) return <p className="m-0 mt-9 max-w-[30em] text-base font-medium text-muted">{t('project.noFolder')}</p>;
  const resume = async (client: string) => {
    const command = resumeCommand(dir, client);
    const notes = projectNotes(graph, project.title).slice(0, SHOWN_NOTES);
    fireBrain(client, [project.path, ...notes.map((note) => note.id)]);
    const isCopied = await navigator.clipboard.writeText(command).then(
      () => true,
      () => false,
    );
    setNotice({ isCopied, command });
  };
  return (
    <>
      <div className="mt-9 flex flex-wrap gap-3">
        <PillButton variant="solid" onClick={() => void resume('claude')}>
          {t('project.resume')}
        </PillButton>
        <PillButton onClick={() => void resume('codex')}>{t('project.openInCodex')}</PillButton>
      </div>
      <div role="status" className="mt-5 min-h-12 max-w-[min(46em,90vw)] text-base font-medium">
        {notice ? (
          <>
            {t(notice.isCopied ? 'project.copied' : 'project.runThis')}
            <code className="block truncate font-mono text-sm text-ink-soft select-all">{notice.command}</code>
          </>
        ) : null}
      </div>
    </>
  );
}
