const JSON_HEADERS = { 'content-type': 'application/json' };

class ApiError extends Error {}

async function send<Result>(path: string, init: RequestInit): Promise<Result> {
  const response = await fetch(path, { credentials: 'same-origin', ...init });
  const data = await response.json();
  if (!response.ok) throw new ApiError(typeof data?.error === 'string' ? data.error : response.statusText);
  return data;
}

export function apiGet<Result>(path: string, params: Record<string, string> = {}): Promise<Result> {
  const search = new URLSearchParams(params).toString();
  return send(search ? `${path}?${search}` : path, {});
}

export function apiSend<Result>(method: 'POST' | 'PUT', path: string, body: object): Promise<Result> {
  return send(path, { method, headers: JSON_HEADERS, body: JSON.stringify(body) });
}

export function apiUpload<Result>(path: string, form: FormData): Promise<Result> {
  return send(path, { method: 'POST', body: form });
}
