import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parseProposals } from '#src/dream/parse-proposals';
import { runDream } from '#src/dream/run-dream';
import { listQueue } from '#src/inbox/approval-queue';
import { createSandbox, type Sandbox } from './sandbox';

const NOW = new Date().toISOString();
const REPLY = `Here you go:
\`\`\`json
[{"type":"rule","title":"Never edit package.json by hand","body":"Add packages only with bun add.","project":"","evidence":"package.json'a elle dokunma"},
 {"type":"task","title":"ignored type","body":"x"},
 {"type":"decision","title":"Use SQLite for search","body":"FTS5 index, notes stay Markdown.","project":"Nyx","evidence":""}]
\`\`\``;

function userLine(text: string): string {
  return `${JSON.stringify({ type: 'user', sessionId: 's1', cwd: '/work/nyx', timestamp: NOW, message: { role: 'user', content: text } })}\n`;
}

describe('dream', () => {
  let sandbox: Sandbox;
  beforeEach(() => {
    sandbox = createSandbox();
    const home = join(sandbox.vault, '..', 'claude');
    mkdirSync(join(home, 'projects', 'nyx'), { recursive: true });
    writeFileSync(
      join(home, 'projects', 'nyx', 'a.jsonl'),
      userLine("package.json'a elle dokunma, bun add kullan") + userLine('<command-name>/clear</command-name>'),
    );
    process.env['CLAUDE_CONFIG_DIR'] = home;
    process.env['CODEX_HOME'] = join(sandbox.vault, '..', 'codex');
    process.env['OPENROUTER_API_KEY'] = 'test-key';
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env['OPENROUTER_API_KEY'];
    sandbox.cleanup();
  });

  it('keeps only well formed rule, decision and note proposals', () => {
    expect(parseProposals(REPLY).map((proposal) => proposal.type)).toEqual(['rule', 'decision']);
    expect(parseProposals('no json here')).toEqual([]);
  });

  it('sends only typed messages and queues new proposals once', async () => {
    const sent: string[] = [];
    vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
      sent.push(init.body);
      return new Response(JSON.stringify({ choices: [{ message: { content: REPLY } }] }), { status: 200 });
    });
    const first = await runDream(sandbox.vault, 7);
    expect(first).toMatchObject({ prompts: 1, added: 2, skipped: 0 });
    expect(sent[0]).toContain('bun add kullan');
    expect(sent[0]).not.toContain('command-name');
    expect(
      listQueue(sandbox.vault)
        .filter((item) => item.kind === 'dream')
        .map((item) => item.target)
        .sort((left, right) => left.localeCompare(right)),
    ).toEqual(['decision', 'rule']);
    const second = await runDream(sandbox.vault, 7);
    expect(second).toMatchObject({ added: 0, skipped: 2 });
  });
});
