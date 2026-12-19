import { accessSync, constants, existsSync, readFileSync } from 'node:fs';
import { openIndex } from '#src/search/index-database';
import { syncIndex } from '#src/search/sync-index';
import { DAY_MS } from '#src/text/dates';
import { HOOK_ERROR_LOG, statePath } from '#src/vault/layout';
import { result, type CheckResult } from './check';

const RECENT_DAYS = 7;

export function vaultCheck(vault: string | null): CheckResult {
  if (!vault) return result('fail', 'doctor.noVault');
  try {
    accessSync(vault, constants.W_OK);
    return result('ok', 'doctor.vault', { vault });
  } catch {
    return result('fail', 'doctor.vaultReadOnly', { vault });
  }
}

export function indexCheck(vault: string): CheckResult {
  try {
    const database = openIndex(vault);
    const { total } = syncIndex(database, vault);
    database.close();
    return result('ok', 'doctor.index', { total });
  } catch (error) {
    return result('fail', 'doctor.indexBroken', { detail: error instanceof Error ? error.message : String(error) });
  }
}

export function hookErrorCheck(vault: string): CheckResult {
  const log = statePath(vault, HOOK_ERROR_LOG);
  if (!existsSync(log)) return result('ok', 'doctor.noHookErrors');
  const since = Date.now() - RECENT_DAYS * DAY_MS;
  const recent = readFileSync(log, 'utf8')
    .split('\n')
    .filter((line) => Date.parse(line.split(' ')[0] ?? '') >= since);
  return recent.length === 0 ? result('ok', 'doctor.noHookErrors') : result('warn', 'doctor.hookErrors', { number: recent.length, log });
}
