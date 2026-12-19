import { copyFileSync, existsSync } from 'node:fs';
import { formatJson, readJsonObject, writeJsonObject } from '#src/config/json-file';
import { launcherPath } from '#src/setup/tool-paths';
import type { Client } from './clients';
import { hookCommandLine, mergeHooks } from './hook-config';

export type ConnectPlan = { file: string; before: string; after: string; isChanged: boolean };

const BACKUP_SUFFIX = '.nyx-backup';

export function planConnection(client: Client, isRemoving: boolean): ConnectPlan {
  const file = client.configFile();
  const config = readJsonObject(file);
  const merged = mergeHooks(config, isRemoving ? null : hookCommandLine(launcherPath(), client.name));
  const before = formatJson(config);
  const after = formatJson(merged);
  return { file, before, after, isChanged: before !== after };
}

// The original file is copied once next to itself before Nyx writes into it.
export function applyConnection(client: Client, isRemoving: boolean): ConnectPlan {
  const plan = planConnection(client, isRemoving);
  if (!plan.isChanged) return plan;
  if (existsSync(plan.file)) copyFileSync(plan.file, `${plan.file}${BACKUP_SUFFIX}`);
  writeJsonObject(plan.file, mergeHooks(readJsonObject(plan.file), isRemoving ? null : hookCommandLine(launcherPath(), client.name)));
  return plan;
}
