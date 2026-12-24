import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { isJsonObject } from '#src/config/json-file';
import { today } from '#src/text/dates';
import { slugify } from '#src/text/slugify';
import { statePath } from '#src/vault/layout';
import { moveToTrash } from '#src/vault/trash';

const CREATION_KINDS = ['image', 'cover', 'video', 'scene'] as const;
export type CreationKind = (typeof CREATION_KINDS)[number];
export type Creation = { id: string; kind: CreationKind; title: string; prompt: string; files: string[]; at: string };

const MEDIA_DIR = 'media';
const CREATIONS_LOG = 'creations.jsonl';
const SLUG_LENGTH = 40;

function isKind(value: unknown): value is CreationKind {
  return CREATION_KINDS.some((kind) => kind === value);
}

// Every creation gets its own dated folder inside the vault, so files stay next to the notes and sync with them.
export function creationFolder(vault: string, kind: CreationKind, title: string): string {
  const base = `${MEDIA_DIR}/${kind}s/${today()}-${slugify(title).slice(0, SLUG_LENGTH) || kind}`;
  let folder = base;
  for (let copy = 2; existsSync(join(vault, folder)); copy += 1) folder = `${base}-${copy}`;
  mkdirSync(join(vault, folder), { recursive: true });
  return folder;
}

export function recordCreation(vault: string, creation: Omit<Creation, 'id' | 'at'>): Creation {
  const record: Creation = { ...creation, id: creation.files[0] ?? creation.title, at: new Date().toISOString() };
  const log = statePath(vault, CREATIONS_LOG);
  mkdirSync(dirname(log), { recursive: true });
  appendFileSync(log, `${JSON.stringify(record)}\n`);
  return record;
}

function toCreation(value: unknown): Creation[] {
  if (!isJsonObject(value)) return [];
  const { id, kind, title, prompt, files, at } = value;
  if (typeof id !== 'string' || !isKind(kind) || typeof at !== 'string' || !Array.isArray(files)) return [];
  const kept = files.filter((file) => typeof file === 'string');
  return [{ id, kind, title: typeof title === 'string' ? title : '', prompt: typeof prompt === 'string' ? prompt : '', files: kept, at }];
}

// Newest first; deleted files drop out and a file made again shows once.
export function listCreations(vault: string): Creation[] {
  const log = statePath(vault, CREATIONS_LOG);
  if (!existsSync(log)) return [];
  return readFileSync(log, 'utf8')
    .split('\n')
    .flatMap((line) => {
      try {
        return toCreation(JSON.parse(line));
      } catch {
        return [];
      }
    })
    .filter((creation) => creation.files.some((file) => existsSync(join(vault, file))))
    .reverse()
    .filter((creation, index, all) => all.findIndex((other) => other.files.join() === creation.files.join()) === index);
}

// Paths come from the browser, so only files under media/ are ever served.
export function requireMediaFile(vault: string, path: string): string {
  const clean = posix.normalize(path);
  if (!clean.startsWith(`${MEDIA_DIR}/`) || clean.includes('..') || !existsSync(join(vault, clean))) throw new NyxError('errors.noteMissing', { path });
  return join(vault, clean);
}

// A folder no other creation still shows goes to the trash whole, so a video takes its plan and scene pictures with it.
export function deleteCreation(vault: string, id: string): void {
  const all = listCreations(vault);
  const creation = all.find((entry) => entry.id === id);
  if (!creation) throw new NyxError('errors.noteMissing', { path: id });
  const others = all.filter((entry) => entry !== creation).flatMap((entry) => entry.files.map((file) => dirname(file)));
  for (const folder of new Set(creation.files.map((file) => dirname(file)))) {
    const isShared = others.includes(folder) || folder === MEDIA_DIR;
    if (isShared) creation.files.filter((file) => dirname(file) === folder && existsSync(join(vault, file))).forEach((file) => moveToTrash(vault, file));
    else moveToTrash(vault, folder);
  }
}
