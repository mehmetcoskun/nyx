import { contextCommand } from '#src/commands/context-command';
import { hookCommand } from '#src/commands/hook-command';
import { initCommand } from '#src/commands/init-command';
import { reindexCommand } from '#src/commands/reindex-command';
import { saveCommand } from '#src/commands/save-command';
import { searchCommand } from '#src/commands/search-command';
import { taskCommand } from '#src/commands/task-command';
import type { Command } from './command';

export const COMMANDS: readonly Command[] = [initCommand, saveCommand, searchCommand, taskCommand, contextCommand, reindexCommand, hookCommand];
