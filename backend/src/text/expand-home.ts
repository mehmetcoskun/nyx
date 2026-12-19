import { homedir } from 'node:os';
import { join } from 'node:path';

const HOME_PREFIX = '~/';

export function expandHome(path: string): string {
  return path.startsWith(HOME_PREFIX) ? join(homedir(), path.slice(HOME_PREFIX.length)) : path;
}
