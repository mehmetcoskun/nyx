import { buildOverview } from '#src/activity/overview';
import { listSessions } from '#src/activity/session-history';
import { readJsonObject } from '#src/config/json-file';
import { CLIENTS } from '#src/connect/clients';
import { hasNyxHooks } from '#src/connect/hook-config';
import { runChecks } from '#src/doctor/run-checks';
import { approveItem, dismissItem } from '#src/inbox/approval-queue';
import { getLanguage, t } from '#src/locales/translate';
import { addTask, completeTask, listTasks, reopenTask } from '#src/tasks/tasks';
import { buildUsageReport } from '#src/usage/usage-report';
import { editNote, getNote, listNotes } from './api-notes';
import { optionalText, readBody, requireFlag, requireText } from './request-body';

type ApiContext = { vault: string; request: Request; url: URL };
type Handler = (context: ApiContext) => unknown;

const GET = 'GET';
const POST = 'POST';
const PUT = 'PUT';

function query(context: ApiContext, key: string): string {
  return context.url.searchParams.get(key) ?? '';
}

async function changeTask({ vault, request }: ApiContext): Promise<unknown> {
  const body = await readBody(request);
  const id = requireText(body, 'id');
  if (requireFlag(body, 'isOpen')) reopenTask(vault, id);
  else completeTask(vault, id);
  return listTasks(vault);
}

async function approve({ vault, request }: ApiContext): Promise<unknown> {
  const body = await readBody(request);
  return { path: approveItem(vault, requireText(body, 'id'), { title: requireText(body, 'title'), body: requireText(body, 'body') }) };
}

async function dismiss({ vault, request }: ApiContext): Promise<unknown> {
  dismissItem(vault, requireText(await readBody(request), 'id'));
  return { isDone: true };
}

async function newTask({ vault, request }: ApiContext): Promise<unknown> {
  const body = await readBody(request);
  return addTask(vault, requireText(body, 'title'), optionalText(body, 'project'));
}

async function saveNoteEdit({ vault, request }: ApiContext): Promise<unknown> {
  const body = await readBody(request);
  return editNote(vault, {
    path: requireText(body, 'path'),
    title: requireText(body, 'title'),
    body: requireText(body, 'body'),
    isPrivate: requireFlag(body, 'isPrivate'),
  });
}

const USAGE_RANGES = new Set([1, 7, 14]);
const DEFAULT_RANGE = 7;
const CLIENT_NAMES = new Set(['claude', 'codex']);

function usage(context: ApiContext): unknown {
  const days = Number(query(context, 'days'));
  const client = query(context, 'client');
  return buildUsageReport(context.vault, { days: USAGE_RANGES.has(days) ? days : DEFAULT_RANGE, client: CLIENT_NAMES.has(client) ? client : null });
}

const ROUTES: Record<string, Handler> = {
  [`${GET} /api/meta`]: ({ vault }) => ({
    language: getLanguage(),
    vault,
    clients: CLIENTS.map((client) => ({ name: client.name, isConnected: hasNyxHooks(readJsonObject(client.configFile())) })),
  }),
  [`${GET} /api/overview`]: ({ vault }) => buildOverview(vault),
  [`${GET} /api/notes`]: (context) => listNotes(context.vault, query(context, 'query')),
  [`${GET} /api/note`]: (context) => getNote(context.vault, query(context, 'path')),
  [`${PUT} /api/note`]: saveNoteEdit,
  [`${GET} /api/tasks`]: ({ vault }) => listTasks(vault),
  [`${POST} /api/tasks`]: newTask,
  [`${POST} /api/tasks/status`]: changeTask,
  [`${POST} /api/queue/approve`]: approve,
  [`${POST} /api/queue/dismiss`]: dismiss,
  [`${GET} /api/usage`]: usage,
  [`${GET} /api/sessions`]: ({ vault }) => listSessions(vault),
  [`${GET} /api/status`]: () => runChecks().map((check) => ({ status: check.status, text: t(check.key, check.values) })),
};

export function findRoute(method: string, pathname: string): Handler | null {
  return ROUTES[`${method} ${pathname}`] ?? null;
}
