import { NyxError } from '#src/cli/nyx-error';
import { isJsonObject, type JsonObject } from '#src/config/json-file';

export async function readBody(request: Request): Promise<JsonObject> {
  const parsed: unknown = await request.json().catch(() => null);
  if (!isJsonObject(parsed)) throw new NyxError('errors.badRequest');
  return parsed;
}

export function requireText(body: JsonObject, key: string): string {
  const value = body[key];
  if (typeof value !== 'string') throw new NyxError('errors.missingField', { field: key });
  return value;
}

export function optionalText(body: JsonObject, key: string): string | null {
  const value = body[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

export function requireFlag(body: JsonObject, key: string): boolean {
  const value = body[key];
  if (typeof value !== 'boolean') throw new NyxError('errors.missingField', { field: key });
  return value;
}
