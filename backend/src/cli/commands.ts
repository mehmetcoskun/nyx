import { brandCommand } from '#src/commands/brand-command';
import { bridgeCommand } from '#src/commands/bridge-command';
import { captureCommand } from '#src/commands/capture-command';
import { connectCommand } from '#src/commands/connect-command';
import { contextCommand } from '#src/commands/context-command';
import { coverCommand } from '#src/commands/cover-command';
import { doctorCommand } from '#src/commands/doctor-command';
import { dreamCommand } from '#src/commands/dream-command';
import { hookCommand } from '#src/commands/hook-command';
import { imageCommand } from '#src/commands/image-command';
import { importCommand } from '#src/commands/import-command';
import { lookCommand } from '#src/commands/look-command';
import { reindexCommand } from '#src/commands/reindex-command';
import { reviewCommand } from '#src/commands/review-command';
import { saveCommand } from '#src/commands/save-command';
import { sceneCommand } from '#src/commands/scene-command';
import { searchCommand } from '#src/commands/search-command';
import { setupCommand } from '#src/commands/setup-command';
import { taskCommand } from '#src/commands/task-command';
import { updateCommand } from '#src/commands/update-command';
import { videoCommand } from '#src/commands/video-command';
import { webCommand } from '#src/commands/web-command';
import type { Command } from './command';

export const COMMANDS: readonly Command[] = [
  setupCommand,
  saveCommand,
  captureCommand,
  dreamCommand,
  lookCommand,
  bridgeCommand,
  imageCommand,
  coverCommand,
  brandCommand,
  videoCommand,
  sceneCommand,
  searchCommand,
  taskCommand,
  contextCommand,
  reviewCommand,
  webCommand,
  importCommand,
  reindexCommand,
  connectCommand,
  doctorCommand,
  updateCommand,
  hookCommand,
];
