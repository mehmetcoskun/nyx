import { existsSync } from 'node:fs';
import { readEnv } from '#src/config/env';
import { readJsonObject } from '#src/config/json-file';
import { CLIENTS } from '#src/connect/clients';
import { hasNyxHooks } from '#src/connect/hook-config';
import { FFMPEG, WHISPER, whisperModel } from '#src/media/local-tools';
import { isBinDirOnPath } from '#src/setup/install-launcher';
import { binDir, launcherPath } from '#src/setup/tool-paths';
import { hasCommand } from '#src/system/run-process';
import { result, type CheckResult } from './check';

export function launcherChecks(): CheckResult[] {
  if (!existsSync(launcherPath())) return [result('warn', 'doctor.noLauncher')];
  return [
    result('ok', 'doctor.launcher', { path: launcherPath() }),
    isBinDirOnPath() ? result('ok', 'doctor.onPath') : result('warn', 'doctor.notOnPath', { dir: binDir() }),
  ];
}

export function clientChecks(): CheckResult[] {
  return CLIENTS.map((client) =>
    hasNyxHooks(readJsonObject(client.configFile()))
      ? result('ok', 'doctor.clientConnected', { client: client.name })
      : result('warn', 'doctor.clientNotConnected', { client: client.name }),
  );
}

// Media tools are optional; their absence only narrows what the see-and-hear module can do.
export function optionalToolChecks(): CheckResult[] {
  const tools = [FFMPEG, WHISPER].map((tool) => (hasCommand(tool) ? result('ok', 'doctor.tool', { tool }) : result('warn', 'doctor.noTool', { tool })));
  const key = readEnv('OPENROUTER_API_KEY') ? result('ok', 'doctor.openRouter') : result('warn', 'doctor.noOpenRouter');
  const whisper = whisperModel() ? result('ok', 'doctor.whisperModel') : result('warn', 'doctor.noWhisperModel');
  return [...tools, whisper, key];
}
