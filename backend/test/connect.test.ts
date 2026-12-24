import { describe, expect, it } from 'vitest';
import { hasNyxHooks, hookCommand, mergeHooks } from '#src/connect/hook-config';

const COMMAND = hookCommand('/home/me/.local/bin/nyx', 'claude', 'linux');
const WINDOWS_COMMAND = hookCommand('C:\\Users\\Coşkun Işık\\.local\\bin\\nyx.exe', 'claude', 'win32');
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

  it('starts without a shell in Claude Code on Windows and is still recognised', () => {
    expect(WINDOWS_COMMAND.args).toEqual(['hook', '--client', 'claude']);
    const once = mergeHooks({ hooks: { Stop: [USER_HOOK] } }, WINDOWS_COMMAND);
    expect(hasNyxHooks(once)).toBe(true);
    expect(mergeHooks(once, WINDOWS_COMMAND)).toEqual(once);
    expect(mergeHooks(once, null)).toEqual({ hooks: { Stop: [USER_HOOK] } });
  });

  it('removes only what Nyx added', () => {
    const removed = mergeHooks(mergeHooks({ hooks: { Stop: [USER_HOOK] } }, COMMAND), null);
    expect(removed).toEqual({ hooks: { Stop: [USER_HOOK] } });
    expect(mergeHooks(mergeHooks({}, COMMAND), null)).toEqual({});
  });
});
