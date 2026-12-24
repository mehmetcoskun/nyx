import { useTranslation } from 'react-i18next';
import { Message } from '@/components/ui/message';
import type { Task } from '@/lib/api-types';
import { cn } from '@/lib/class-names';
import { formatDay } from '@/lib/time';

type TaskListProps = { tasks: Task[]; isBusy: boolean; onToggle: (id: string, isOpen: boolean) => void };

export function TaskList({ tasks, isBusy, onToggle }: TaskListProps) {
  const { t, i18n } = useTranslation();
  if (tasks.length === 0) return <Message>{t('tasks.empty')}</Message>;
  return (
    <ul className="m-0 list-none p-0">
      {tasks.map((task) => (
        <li key={task.id}>
          <label className="flex cursor-pointer items-center gap-2.5 border-b border-line-soft px-3.5 py-2.5">
            <input type="checkbox" checked={!task.isOpen} disabled={isBusy} onChange={() => onToggle(task.id, !task.isOpen)} className="size-4 accent-ink" />
            <span className={cn('flex-1', !task.isOpen && 'text-muted line-through')}>{task.title}</span>
            <span className="text-[13px] text-muted">{task.project ?? t('notes.general')}</span>
            <span className="w-14 text-right text-[13px] text-muted">{formatDay(task.created, i18n.language)}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
