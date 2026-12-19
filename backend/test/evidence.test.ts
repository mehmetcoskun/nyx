import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listViolations } from '#src/evidence/evidence-log';
import { readLastTurn } from '#src/evidence/turn-actions';
import { handleHook } from '#src/hooks/handle-hook';
import { parseHookInput } from '#src/hooks/hook-input';
import { saveNote } from '#src/notes/save-note';
import { createSandbox, type Sandbox } from './sandbox';

function claude(lines: object[]): string {
  return lines.map((line) => JSON.stringify(line)).join('\n');
}

const user = (text: string) => ({ type: 'user', message: { role: 'user', content: text } });
const bash = (command: string) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command } }] } });
const edit = (path: string, text: string) => ({
  type: 'assistant',
  message: { content: [{ type: 'tool_use', name: 'Edit', input: { file_path: path, new_string: text } }] },
});

describe('evidence checker', () => {
  let sandbox: Sandbox;
  let transcript = '';
  beforeEach(() => {
    sandbox = createSandbox();
    transcript = join(sandbox.vault, '..', 'turn.jsonl');
    saveNote(sandbox.vault, {
      type: 'rule',
      title: 'No co-author lines',
      body: 'Commits carry no co-author.',
      tags: [],
      project: null,
      extra: { forbid: 'Co-Authored-By', forbidIn: 'command' },
    });
    saveNote(sandbox.vault, {
      type: 'rule',
      title: 'Packages only with bun add',
      body: 'Never edit package.json.',
      tags: [],
      project: 'Shop',
      extra: { forbid: 'package\\.json$', forbidIn: 'file' },
    });
  });
  afterEach(() => sandbox.cleanup());

  const stop = (isRetry = false) =>
    handleHook({
      vault: sandbox.vault,
      client: 'claude',
      now: '2026-12-19T10:00:00Z',
      input: parseHookInput(JSON.stringify({ hook_event_name: 'Stop', session_id: 's', cwd: '/x', transcript_path: transcript, stop_hook_active: isRetry })),
    });

  it('reads only the actions after the last typed message', () => {
    writeFileSync(transcript, claude([user('first'), bash('git commit -m "a\n\nCo-Authored-By: x"'), user('second'), bash('ls')]));
    expect(readLastTurn(transcript)).toEqual([{ kind: 'command', value: 'ls' }]);
  });

  it('blocks a turn that breaks a rule, logs the evidence and lets the retry through', () => {
    writeFileSync(transcript, claude([user('commit it'), bash('git commit -m "fix\n\nCo-Authored-By: Claude"')]));
    const output = JSON.parse(stop());
    expect(output.decision).toBe('block');
    expect(output.reason).toContain('No co-author lines');
    expect(listViolations(sandbox.vault)[0]?.evidence).toContain('Co-Authored-By');
    expect(stop(true)).toBe('');
  });

  it('respects scope and project', () => {
    writeFileSync(transcript, claude([user('go'), edit('/x/package.json', 'Co-Authored-By in a file is fine')]));
    expect(stop()).toBe('');
  });

  it('reads Codex patches and shell calls', () => {
    const lines = [
      { type: 'event_msg', payload: { type: 'user_message', message: 'go' } },
      {
        type: 'response_item',
        payload: { type: 'function_call', name: 'shell', arguments: JSON.stringify({ command: ['bash', '-lc', 'git commit -m "x Co-Authored-By: y"'] }) },
      },
      {
        type: 'response_item',
        payload: { type: 'custom_tool_call', name: 'apply_patch', input: '*** Begin Patch\n*** Update File: src/a.ts\n+x\n*** End Patch' },
      },
    ];
    writeFileSync(transcript, claude(lines));
    expect(readLastTurn(transcript).map((action) => action.kind)).toEqual(['command', 'file', 'content']);
    expect(JSON.parse(stop()).decision).toBe('block');
  });
});
