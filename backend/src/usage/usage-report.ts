import { basename } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { listSessions } from '#src/activity/session-history';
import { findProject } from '#src/context/find-project';
import { DAY_MS, toLocalDay } from '#src/text/dates';
import type { TokenCounts } from './usage-entry';
import { openUsage } from './usage-store';

export type UsageFilter = { days: number; client: string | null };
type Row = TokenCounts & { client: string; session: string; cwd: string; model: string; day: string; firstTime: string };
type ProjectUsage = TokenCounts & { name: string | null; sessions: number; total: number };
type SessionUsage = { session: string; started: string; project: string | null; client: string; prompts: number; tokens: number };

export type UsageReport = {
  totals: TokenCounts & { claude: number; codex: number };
  sessions: number;
  delivered: number;
  daily: { day: string; claude: number; codex: number }[];
  models: { model: string; client: string; tokens: number }[];
  projects: ProjectUsage[];
  topSessions: SessionUsage[];
};

const TOP_SESSIONS = 20;

function sumOf(row: TokenCounts): number {
  return row.input + row.cacheRead + row.cacheWrite + row.output;
}

function number(row: Record<string, unknown>, key: string): number {
  const value = row[key];
  return typeof value === 'number' ? value : 0;
}

function text(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  return typeof value === 'string' ? value : '';
}

function readRows(database: DatabaseSync, since: string, client: string | null): Row[] {
  return database
    .prepare('SELECT * FROM usage WHERE day >= ? AND (? IS NULL OR client = ?)')
    .all(since, client, client)
    .map((row) => ({
      client: text(row, 'client'),
      session: text(row, 'session'),
      cwd: text(row, 'cwd'),
      model: text(row, 'model'),
      day: text(row, 'day'),
      firstTime: text(row, 'first_time'),
      input: number(row, 'input'),
      cacheRead: number(row, 'cache_read'),
      cacheWrite: number(row, 'cache_write'),
      output: number(row, 'output'),
    }));
}

function readPrompts(database: DatabaseSync, since: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of database.prepare('SELECT session, sum(count) AS total FROM prompts WHERE day >= ? GROUP BY session').all(since)) {
    counts.set(text(row, 'session'), number(row, 'total'));
  }
  return counts;
}

function addTokens(target: TokenCounts, row: TokenCounts): void {
  target.input += row.input;
  target.cacheRead += row.cacheRead;
  target.cacheWrite += row.cacheWrite;
  target.output += row.output;
}

function summarizeProjects(rows: Row[], projectOf: (cwd: string) => string | null): ProjectUsage[] {
  const projects = new Map<string, ProjectUsage & { sessionIds: Set<string> }>();
  for (const row of rows) {
    const name = projectOf(row.cwd);
    const key = name ?? '';
    const entry = projects.get(key) ?? { name, sessions: 0, total: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0, sessionIds: new Set<string>() };
    addTokens(entry, row);
    entry.total += sumOf(row);
    entry.sessionIds.add(row.session);
    projects.set(key, entry);
  }
  return [...projects.values()].map(({ sessionIds, ...entry }) => ({ ...entry, sessions: sessionIds.size })).sort((left, right) => right.total - left.total);
}

function summarizeSessions(rows: Row[], prompts: Map<string, number>, projectOf: (cwd: string) => string | null): SessionUsage[] {
  const sessions = new Map<string, SessionUsage>();
  for (const row of rows) {
    const entry = sessions.get(row.session) ?? {
      session: row.session,
      started: row.firstTime,
      project: projectOf(row.cwd),
      client: row.client,
      prompts: prompts.get(row.session) ?? 0,
      tokens: 0,
    };
    entry.tokens += sumOf(row);
    if (row.firstTime < entry.started) entry.started = row.firstTime;
    sessions.set(row.session, entry);
  }
  return [...sessions.values()].sort((left, right) => right.tokens - left.tokens);
}

function dayList(days: number): string[] {
  return Array.from({ length: days }, (_, index) => toLocalDay(new Date(Date.now() - (days - 1 - index) * DAY_MS)));
}

export function buildUsageReport(vault: string, filter: UsageFilter): UsageReport {
  const days = dayList(filter.days);
  const since = days[0] ?? toLocalDay(new Date());
  const database = openUsage(vault);
  const rows = readRows(database, since, filter.client);
  const prompts = readPrompts(database, since);
  database.close();
  const projectNames = new Map<string, string | null>();
  const projectOf = (cwd: string): string | null => {
    // Without a project note the folder name still says more than "no project".
    if (!projectNames.has(cwd)) projectNames.set(cwd, cwd ? (findProject(vault, cwd)?.title ?? (basename(cwd) || null)) : null);
    return projectNames.get(cwd) ?? null;
  };
  const totals = { claude: 0, codex: 0, input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
  const daily = days.map((day) => ({ day, claude: 0, codex: 0 }));
  const models = new Map<string, { model: string; client: string; tokens: number }>();
  for (const row of rows) {
    const tokens = sumOf(row);
    addTokens(totals, row);
    const bucket = daily.find((entry) => entry.day === row.day);
    if (row.client === 'codex') totals.codex += tokens;
    else totals.claude += tokens;
    if (bucket) bucket[row.client === 'codex' ? 'codex' : 'claude'] += tokens;
    const model = models.get(row.model) ?? { model: row.model, client: row.client, tokens: 0 };
    model.tokens += tokens;
    models.set(row.model, model);
  }
  const sessions = summarizeSessions(rows, prompts, projectOf);
  const delivered = listSessions(vault)
    .filter((session) => toLocalDay(new Date(session.started)) >= since && (filter.client === null || session.client === filter.client))
    .reduce((sum, session) => sum + session.delivered, 0);
  return {
    totals,
    sessions: sessions.length,
    delivered,
    daily,
    models: [...models.values()].sort((left, right) => right.tokens - left.tokens),
    projects: summarizeProjects(rows, projectOf),
    topSessions: sessions.slice(0, TOP_SESSIONS),
  };
}
