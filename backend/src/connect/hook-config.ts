import { isJsonObject, type JsonObject } from '#src/config/json-file';
import { HOOK_EVENTS } from './clients';

const HOOK_MARKER = ' hook --client ';
const STATUS_MESSAGE = 'Nyx';

export function hookCommandLine(launcher: string, client: string): string {
  return `"${launcher}"${HOOK_MARKER}${client}`;
}

function isNyxHandler(handler: unknown): boolean {
  if (!isJsonObject(handler)) return false;
  const command = handler['command'];
  return typeof command === 'string' && command.includes(HOOK_MARKER) && command.includes('nyx');
}

// A group is Nyx's when every handler in it is; groups the user wrote stay untouched.
function isNyxGroup(group: unknown): boolean {
  if (!isJsonObject(group)) return false;
  const handlers = group['hooks'];
  return Array.isArray(handlers) && handlers.length > 0 && handlers.every(isNyxHandler);
}

function withoutNyx(groups: unknown): unknown[] {
  return Array.isArray(groups) ? groups.filter((group) => !isNyxGroup(group)) : [];
}

export function mergeHooks(config: JsonObject, command: string | null): JsonObject {
  const current = isJsonObject(config['hooks']) ? config['hooks'] : {};
  const hooks: JsonObject = {};
  for (const [event, groups] of Object.entries(current)) hooks[event] = withoutNyx(groups);
  if (command !== null) {
    for (const event of HOOK_EVENTS) {
      hooks[event] = [...withoutNyx(hooks[event]), { hooks: [{ type: 'command', command, statusMessage: STATUS_MESSAGE }] }];
    }
  }
  const kept = Object.fromEntries(Object.entries(hooks).filter(([, groups]) => Array.isArray(groups) && groups.length > 0));
  const rest = Object.fromEntries(Object.entries(config).filter(([key]) => key !== 'hooks'));
  return Object.keys(kept).length > 0 ? { ...rest, hooks: kept } : rest;
}

export function hasNyxHooks(config: JsonObject): boolean {
  const hooks = config['hooks'];
  return isJsonObject(hooks) && HOOK_EVENTS.every((event) => Array.isArray(hooks[event]) && hooks[event].some(isNyxGroup));
}
