import { join } from 'node:path';
import { TRASH_DIR } from './trash';

const NOTE_TYPES = ['note', 'decision', 'rule', 'person', 'project', 'task', 'session', 'source'] as const;

export type NoteType = (typeof NOTE_TYPES)[number];

export const NOTE_FOLDERS: Record<NoteType, string> = {
  note: 'notes',
  decision: 'decisions',
  rule: 'rules',
  person: 'people',
  project: 'projects',
  task: 'tasks',
  session: 'sessions',
  source: 'sources',
};

export const ME_FILE = 'me.md';
export const RULES_FILE = 'rules.md';
export const SETTINGS_FILE = 'nyx.json';
export const STATE_DIR = '.nyx';
export const INBOX_DIR = 'inbox';
export const HOOK_ERROR_LOG = 'hook-errors.log';
export const DEFAULT_NOTE_TYPE: NoteType = 'note';
export const MARKDOWN_EXTENSION = '.md';

// Folders that hold tools or other apps' data, never notes. The inbox holds drafts waiting for approval.
export const SKIPPED_DIRS = new Set([STATE_DIR, INBOX_DIR, '.git', '.obsidian', TRASH_DIR, 'node_modules']);

export function isNoteType(value: unknown): value is NoteType {
  return NOTE_TYPES.some((type) => type === value);
}

export function statePath(vault: string, file: string): string {
  return join(vault, STATE_DIR, file);
}
