import { initCommand } from '#src/commands/init-command';
import { reindexCommand } from '#src/commands/reindex-command';
import { saveCommand } from '#src/commands/save-command';
import { searchCommand } from '#src/commands/search-command';
import type { Command } from './command';

export const COMMANDS: readonly Command[] = [initCommand, saveCommand, searchCommand, reindexCommand];
