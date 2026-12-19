import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildUsageReport } from '#src/usage/usage-report';
import { createSandbox, type Sandbox } from './sandbox';

const NOW = new Date().toISOString();

function claudeReply(id: string, output: number): string {
  const message = {
    id,
    model: 'claude-test',
    usage: { input_tokens: 10, cache_read_input_tokens: 100, cache_creation_input_tokens: 5, output_tokens: output },
  };
  return `${JSON.stringify({ type: 'assistant', sessionId: 'c1', cwd: '/work/shop', timestamp: NOW, message })}\n`;
}

function codexLines(): string {
  const usage = { input_tokens: 50, cached_input_tokens: 30, cache_write_input_tokens: 0, output_tokens: 7 };
  return [
    { type: 'session_meta', timestamp: NOW, payload: { id: 'x1', cwd: '/work/blog' } },
    { type: 'turn_context', timestamp: NOW, payload: { model: 'gpt-test' } },
    { type: 'event_msg', timestamp: NOW, payload: { type: 'user_message' } },
    { type: 'event_msg', timestamp: NOW, payload: { type: 'token_count', info: { last_token_usage: usage } } },
  ]
    .map((line) => `${JSON.stringify(line)}\n`)
    .join('');
}

describe('usage', () => {
  let sandbox: Sandbox;
  let claudeLog: string;
  beforeEach(() => {
    sandbox = createSandbox();
    const root = join(sandbox.vault, '..');
    process.env['CLAUDE_CONFIG_DIR'] = join(root, 'claude');
    process.env['CODEX_HOME'] = join(root, 'codex');
    mkdirSync(join(root, 'claude/projects/shop'), { recursive: true });
    mkdirSync(join(root, 'codex/sessions/2026'), { recursive: true });
    claudeLog = join(root, 'claude/projects/shop/c1.jsonl');
    const prompt = JSON.stringify({ type: 'user', sessionId: 'c1', cwd: '/work/shop', timestamp: NOW, message: { content: 'hello' } });
    writeFileSync(claudeLog, `${prompt}\n${claudeReply('m1', 20)}${claudeReply('m1', 20)}`);
    writeFileSync(join(root, 'codex/sessions/2026/x1.jsonl'), codexLines());
  });
  afterEach(() => sandbox.cleanup());

  it('counts each reply once and splits cached input for Codex', () => {
    const report = buildUsageReport(sandbox.vault, { days: 7, client: null });
    expect(report.totals.claude).toBe(135);
    expect(report.totals.codex).toBe(57);
    expect(report.totals.cacheRead).toBe(130);
    expect(report.topSessions.find((session) => session.session === 'c1')?.prompts).toBe(1);
    expect(report.models.map((model) => model.model)).toEqual(['claude-test', 'gpt-test']);
  });

  it('reads only what was appended since the last time', () => {
    buildUsageReport(sandbox.vault, { days: 7, client: null });
    appendFileSync(claudeLog, claudeReply('m2', 40));
    const report = buildUsageReport(sandbox.vault, { days: 7, client: 'claude' });
    expect(report.totals.claude).toBe(135 + 155);
    expect(report.totals.codex).toBe(0);
  });
});
