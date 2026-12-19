import { describe, expect, it } from 'vitest';
import { hasNyxHooks, hookCommandLine, mergeHooks } from '#src/connect/hook-config';

const COMMAND = hookCommandLine('/home/me/.local/bin/nyx', 'claude');
const USER_HOOK = { hooks: [{ type: 'command', command: 'say done' }] };

describe('hook config', () => {
  it('adds Nyx next to the user hooks and keeps other settings', () => {
    const merged = mergeHooks({ model: 'opus', hooks: { Stop: [USER_HOOK], SessionStart: [USER_HOOK] } }, COMMAND);
    expect(merged['model']).toBe('opus');
    expect(hasNyxHooks(merged)).toBe(true);
    expect(JSON.stringify(merged)).toContain('say done');
  });

  it('does not add Nyx twice', () => {
    const once = mergeHooks({}, COMMAND);
    expect(mergeHooks(once, COMMAND)).toEqual(once);
  });

  it('removes only what Nyx added', () => {
    const removed = mergeHooks(mergeHooks({ hooks: { Stop: [USER_HOOK] } }, COMMAND), null);
    expect(removed).toEqual({ hooks: { Stop: [USER_HOOK] } });
    expect(mergeHooks(mergeHooks({}, COMMAND), null)).toEqual({});
  });
});
