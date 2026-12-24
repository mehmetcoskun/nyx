import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Scene } from '@/components/layout/scene';
import { ErrorMessage } from '@/components/ui/error-message';
import { PillButton } from '@/components/ui/pill-button';
import { SceneTitle } from '@/components/ui/scene-title';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { useTaskChanges } from '@/features/tasks/use-task-changes';
import { useTasks } from '@/features/tasks/use-tasks';
import { useGoBack } from '@/hooks/use-go-back';
import { cn } from '@/lib/class-names';
import { ROW_LIST } from './row-styles';

export function ProjectTasks({ project }: { project: string }) {
  const { t } = useTranslation();
  const goBack = useGoBack();
  const tasks = useTasks();
  const change = useTaskChanges();
  const [title, setTitle] = useState('');
  const own = tasks.data?.filter((task) => task.project === project) ?? [];
  const error = tasks.error ?? change.error;

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim().length > 0) change.mutate({ action: 'add', title, project }, { onSuccess: () => setTitle('') });
  };

  return (
    <Scene>
      <SceneTitle>{t('project.tasksTitle')}</SceneTitle>
      <div className={ROW_LIST}>
        {error ? <ErrorMessage error={error} /> : null}
        {tasks.isPending ? <SkeletonLines size="short" /> : null}
        {own.map((task) => (
          <label key={task.id} className="flex min-h-[60px] cursor-pointer items-center gap-4 border-b border-line">
            <input
              type="checkbox"
              checked={!task.isOpen}
              disabled={change.isPending}
              onChange={() => change.mutate({ action: 'status', id: task.id, isOpen: !task.isOpen })}
              className="size-5 shrink-0 accent-ink"
            />
            <span className={cn('min-w-0 flex-1 truncate text-xl font-semibold', !task.isOpen && 'text-muted line-through')}>{task.title}</span>
          </label>
        ))}
        <form onSubmit={add}>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('tasks.newTitle')}
            aria-label={t('tasks.newTitle')}
            className="h-[60px] w-full border-0 bg-transparent px-0 text-xl font-semibold text-ink outline-none placeholder:text-muted"
          />
        </form>
      </div>
      <PillButton onClick={goBack} className="mt-5 shrink-0">
        {t('nav.back')}
      </PillButton>
    </Scene>
  );
}
