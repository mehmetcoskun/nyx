import type { Command } from '#src/cli/command';
import { NyxError } from '#src/cli/nyx-error';
import { writeLine } from '#src/cli/output';
import { optionFlag, optionText, parseOptions } from '#src/cli/parse-options';
import { t } from '#src/locales/translate';
import { addTask, completeTask, listTasks } from '#src/tasks/tasks';
import { requireVault } from '#src/vault/current-vault';

export const taskCommand: Command = {
  name: 'task',
  run: (args) => {
    const [action, ...rest] = args;
    const parsed = parseOptions(rest, { project: { type: 'string' }, all: { type: 'boolean' } });
    const vault = requireVault();
    const text = parsed.positionals.join(' ').trim();
    if (action === 'add') {
      const task = addTask(vault, text, optionText(parsed, 'project'));
      writeLine(t('task.added', { id: task.id }));
    } else if (action === 'done') {
      completeTask(vault, text);
      writeLine(t('task.completed', { id: text }));
    } else if (action === 'list' || action === undefined) {
      const tasks = listTasks(vault).filter((task) => task.isOpen || optionFlag(parsed, 'all'));
      if (tasks.length === 0) writeLine(t('task.empty'));
      for (const task of tasks) writeLine(`${task.isOpen ? '[ ]' : '[x]'} ${task.id} — ${task.title}`);
    } else {
      throw new NyxError('errors.unknownAction', { action });
    }
  },
};
