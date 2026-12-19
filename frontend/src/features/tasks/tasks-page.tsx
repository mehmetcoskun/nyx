import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { ErrorMessage } from '@/components/ui/error-message';
import { Panel } from '@/components/ui/panel';
import { SkeletonLines } from '@/components/ui/skeleton-lines';
import { FIELD } from '@/components/ui/styles';
import { TaskList } from './task-list';
import { useTaskChanges } from './use-task-changes';
import { useTasks } from './use-tasks';

export function TasksPage() {
  const { t } = useTranslation();
  const tasks = useTasks();
  const change = useTaskChanges();
  const [title, setTitle] = useState('');
  const [project, setProject] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (title.trim().length === 0) return;
    change.mutate({ action: 'add', title, project }, { onSuccess: () => setTitle('') });
  };
  const toggle = (id: string, isOpen: boolean) => change.mutate({ action: 'status', id, isOpen });
  const all = tasks.data ?? [];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-3.5">
      <form onSubmit={submit} className="flex shrink-0 gap-2 rounded-[10px] border border-line bg-panel p-2.5">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={t('tasks.newTitle')}
          aria-label={t('tasks.newTitle')}
          className={`${FIELD} flex-[2]`}
        />
        <input
          value={project}
          onChange={(event) => setProject(event.target.value)}
          placeholder={t('tasks.newProject')}
          aria-label={t('tasks.newProject')}
          className={`${FIELD} flex-1`}
        />
        <Button type="submit" disabled={change.isPending}>
          {t('tasks.add')}
        </Button>
      </form>
      {change.error ? <ErrorMessage error={change.error} /> : null}
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5">
        <Panel title={t('tasks.open')} aside={tasks.data ? String(all.filter((task) => task.isOpen).length) : null}>
          {tasks.error ? <ErrorMessage error={tasks.error} /> : null}
          {tasks.data ? <TaskList tasks={all.filter((task) => task.isOpen)} isBusy={change.isPending} onToggle={toggle} /> : <SkeletonLines />}
        </Panel>
        <Panel title={t('tasks.done')}>
          {tasks.data ? <TaskList tasks={all.filter((task) => !task.isOpen)} isBusy={change.isPending} onToggle={toggle} /> : <SkeletonLines />}
        </Panel>
      </div>
    </div>
  );
}
