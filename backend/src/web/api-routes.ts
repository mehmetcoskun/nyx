import { buildGraph } from '#src/activity/memory-graph';
import { buildOverview } from '#src/activity/overview';
import { listSessions } from '#src/activity/session-history';
import { DEFAULT_DREAM_DAYS } from '#src/commands/dream-command';
import { readJsonObject } from '#src/config/json-file';
import { CLIENTS } from '#src/connect/clients';
import { hasNyxHooks } from '#src/connect/hook-config';
import { runChecks } from '#src/doctor/run-checks';
import { runDream } from '#src/dream/run-dream';
import { listViolations } from '#src/evidence/evidence-log';
import { listRuleChecks } from '#src/evidence/rule-checks';
import { approveItem, dismissItem } from '#src/inbox/approval-queue';
import { undoDecision } from '#src/inbox/last-decision';
import { getLanguage, t } from '#src/locales/translate';
import { measureMachine } from '#src/machine/measure-machine';
import { addTask, completeTask, listTasks, reopenTask } from '#src/tasks/tasks';
import { buildUsageReport } from '#src/usage/usage-report';
import { bridgeImport, bridgePack, bridgePreview } from './api-bridge';
import { captureEdit, captureList, captureNew, captureRetry, captureUpload } from './api-captures';
import { deleteNote, editNote, getNote, listNotes } from './api-notes';
import {
  brandSave,
  mediaFile,
  studioCover,
  studioDelete,
  studioImage,
  studioScene,
  studioState,
  videoPlan,
  videoPlanGet,
  videoPlanSave,
  videoRender,
} from './api-studio';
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
  const tags = (optionalText(body, 'tags') ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
  // A missing project keeps the draft's own; an empty one means the note belongs to no project.
  const project = 'project' in body ? optionalText(body, 'project') : undefined;
  return { path: approveItem(vault, requireText(body, 'id'), { title: requireText(body, 'title'), body: requireText(body, 'body'), tags, project }) };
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
    forbid: typeof body['forbid'] === 'string' ? body['forbid'].trim() : undefined,
    forbidIn: typeof body['forbidIn'] === 'string' ? body['forbidIn'] : undefined,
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
  [`${GET} /api/graph`]: ({ vault }) => buildGraph(vault),
  [`${POST} /api/dream`]: ({ vault }) => runDream(vault, DEFAULT_DREAM_DAYS),
  [`${GET} /api/notes`]: (context) => listNotes(context.vault, query(context, 'query')),
  [`${GET} /api/note`]: (context) => getNote(context.vault, query(context, 'path')),
  [`${PUT} /api/note`]: saveNoteEdit,
  [`${POST} /api/note/delete`]: async ({ vault, request }) => deleteNote(vault, requireText(await readBody(request), 'path')),
  [`${GET} /api/tasks`]: ({ vault }) => listTasks(vault),
  [`${POST} /api/tasks`]: newTask,
  [`${POST} /api/tasks/status`]: changeTask,
  [`${POST} /api/queue/approve`]: approve,
  [`${POST} /api/queue/dismiss`]: dismiss,
  [`${POST} /api/queue/undo`]: ({ vault }) => undoDecision(vault),
  [`${GET} /api/usage`]: usage,
  [`${GET} /api/machine`]: ({ vault }) => measureMachine(vault),
  [`${GET} /api/captures`]: captureList,
  [`${POST} /api/captures`]: captureNew,
  [`${PUT} /api/captures`]: captureEdit,
  [`${POST} /api/captures/upload`]: captureUpload,
  [`${POST} /api/captures/retry`]: captureRetry,
  [`${GET} /api/sessions`]: ({ vault }) => listSessions(vault),
  [`${GET} /api/studio`]: studioState,
  [`${PUT} /api/brand`]: brandSave,
  [`${POST} /api/studio/image`]: studioImage,
  [`${POST} /api/studio/cover`]: studioCover,
  [`${GET} /api/media`]: mediaFile,
  [`${GET} /api/studio/plan`]: videoPlanGet,
  [`${POST} /api/studio/plan`]: videoPlan,
  [`${PUT} /api/studio/plan`]: videoPlanSave,
  [`${POST} /api/studio/video`]: videoRender,
  [`${POST} /api/studio/scene`]: studioScene,
  [`${POST} /api/studio/delete`]: studioDelete,
  [`${GET} /api/bridge`]: bridgePack,
  [`${POST} /api/bridge/preview`]: bridgePreview,
  [`${POST} /api/bridge/import`]: bridgeImport,
  [`${GET} /api/evidence`]: ({ vault }) => ({
    checks: listRuleChecks(vault).map(({ path, title, pattern, scope, project }) => ({ path, title, pattern: pattern.source, scope, project })),
    violations: listViolations(vault),
  }),
  [`${GET} /api/status`]: () => runChecks().map((check) => ({ status: check.status, text: t(check.key, check.values) })),
};

export function findRoute(method: string, pathname: string): Handler | null {
  return ROUTES[`${method} ${pathname}`] ?? null;
}
