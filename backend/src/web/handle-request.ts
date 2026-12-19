import { NyxError } from '#src/cli/nyx-error';
import { t } from '#src/locales/translate';
import { findRoute } from './api-routes';
import { serveStatic } from './static-files';
import { hasKey, isLocalHost, KEY_PARAM, keyCookie } from './web-access';

export type WebApp = { vault: string; key: string; port: number; distDir: string };

const API_PREFIX = '/api/';
const STATUS_BAD_REQUEST = 400;
const STATUS_FORBIDDEN = 403;
const STATUS_NOT_FOUND = 404;
const STATUS_REDIRECT = 303;
const STATUS_SERVER_ERROR = 500;

function errorResponse(status: number, message: string): Response {
  return Response.json({ error: message }, { status });
}

async function handleApi(app: WebApp, request: Request, url: URL): Promise<Response> {
  if (!hasKey(request, app.key)) return errorResponse(STATUS_FORBIDDEN, t('web.forbidden'));
  const handler = findRoute(request.method, url.pathname);
  if (!handler) return errorResponse(STATUS_NOT_FOUND, t('web.notFound'));
  try {
    const result = await handler({ vault: app.vault, request, url });
    return result instanceof Response ? result : Response.json(result);
  } catch (error) {
    if (error instanceof NyxError) return errorResponse(STATUS_BAD_REQUEST, t(error.key, error.values));
    return errorResponse(STATUS_SERVER_ERROR, error instanceof Error ? error.message : String(error));
  }
}

export async function handleRequest(app: WebApp, request: Request): Promise<Response> {
  if (!isLocalHost(request, app.port)) return errorResponse(STATUS_FORBIDDEN, t('web.forbidden'));
  const url = new URL(request.url);
  if (url.searchParams.get(KEY_PARAM) === app.key) {
    return new Response(null, { status: STATUS_REDIRECT, headers: { location: url.pathname, 'set-cookie': keyCookie(app.key) } });
  }
  if (url.pathname.startsWith(API_PREFIX)) return handleApi(app, request, url);
  return serveStatic(app.distDir, url.pathname);
}
