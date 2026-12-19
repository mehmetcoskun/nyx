import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { NyxError } from '#src/cli/nyx-error';
import { clip } from '#src/context/context-budget';
import { addInboxItem, listInboxItems, readInboxItem, updateInboxItem, type InboxItem } from '#src/inbox/inbox-items';
import { t } from '#src/locales/translate';
import { describeMedia } from '#src/media/describe-media';
import { today } from '#src/text/dates';
import { slugify } from '#src/text/slugify';
import { INBOX_DIR } from '#src/vault/layout';
import { detectCapture, isCaptureType, isMedia, typeOfName, type CaptureType, type DetectedCapture } from './detect-capture';
import { guessProject } from './guess-project';
import { readWebPage } from './read-web-page';
import { summarizeText } from './summarize-text';

const STATUSES = ['working', 'ready', 'waiting', 'failed'] as const;
type CaptureStatus = (typeof STATUSES)[number];
export type Capture = {
  id: string;
  type: CaptureType;
  title: string;
  body: string;
  url: string | null;
  file: string | null;
  project: string | null;
  tags: string;
  status: CaptureStatus;
  error: string | null;
  captured: string;
};
export type CaptureRequest = { input: string; project: string | null; upload?: { name: string; data: Uint8Array } };

const FILES_DIR = `${INBOX_DIR}/files`;
const TITLE_LENGTH = 70;

function isStatus(value: unknown): value is CaptureStatus {
  return STATUSES.some((status) => status === value);
}

function storeFile(vault: string, name: string, write: (target: string) => void): string {
  const extension = extname(name);
  const path = `${FILES_DIR}/${today()}-${slugify(basename(name, extension)) || 'file'}${extension.toLowerCase()}`;
  mkdirSync(join(vault, FILES_DIR), { recursive: true });
  write(join(vault, path));
  return path;
}

function toCapture(item: InboxItem): Capture {
  const { extra } = item;
  return {
    id: item.path,
    type: isCaptureType(extra['capture']) ? extra['capture'] : 'text',
    title: item.title,
    body: item.body,
    url: extra['url'] ?? null,
    file: extra['file'] ?? null,
    project: item.project,
    tags: extra['tags'] ?? '',
    status: isStatus(extra['status']) ? extra['status'] : 'ready',
    error: extra['error'] ?? null,
    captured: extra['captured'] ?? item.created,
  };
}

function initialStatus(type: CaptureType): CaptureStatus {
  if (type === 'link') return 'working';
  return isMedia(type) ? 'waiting' : 'ready';
}

function describe(detected: DetectedCapture, upload: CaptureRequest['upload']): { title: string; body: string } {
  if (upload) return { title: upload.name, body: '' };
  if (detected.path && detected.type === 'text') return { title: basename(detected.path), body: readFileSync(detected.path, 'utf8') };
  if (detected.path) return { title: basename(detected.path), body: '' };
  if (detected.url) return { title: detected.url.replace(/^https?:\/\//, ''), body: '' };
  return { title: clip(detected.text.split('\n')[0] ?? detected.text, TITLE_LENGTH), body: detected.text };
}

function detect(request: CaptureRequest): DetectedCapture {
  if (request.upload) return { type: typeOfName(request.upload.name), url: null, path: null, text: '' };
  const detected = detectCapture(request.input);
  if (detected.type === 'text' && detected.text.length === 0 && !detected.path) throw new NyxError('errors.emptyCapture');
  return detected;
}

// Uploaded and local media files are kept inside the vault, so a capture still works after the original is gone.
function keepFile(vault: string, detected: DetectedCapture, upload: CaptureRequest['upload']): string | null {
  if (upload) return storeFile(vault, upload.name, (target) => writeFileSync(target, upload.data));
  const { path } = detected;
  if (!path || !isMedia(detected.type)) return null;
  return storeFile(vault, path, (target) => copyFileSync(path, target));
}

export function createCapture(vault: string, request: CaptureRequest): Capture {
  const detected = detect(request);
  const { upload } = request;
  const described = describe(detected, upload);
  const source = detected.path ?? detected.url ?? upload?.name ?? '';
  const file = keepFile(vault, detected, upload);
  const project = request.project ?? guessProject(vault, `${described.title}\n${described.body}`);
  const extra: Record<string, string> = { capture: detected.type, status: initialStatus(detected.type), captured: new Date().toISOString() };
  if (detected.url) extra['url'] = detected.url;
  if (file) extra['file'] = file;
  const target = detected.type === 'text' ? 'note' : 'source';
  const path = addInboxItem(vault, { kind: 'capture', title: described.title, body: described.body, target, source, project, extra });
  return requireCapture(vault, path ?? '');
}

export function requireCapture(vault: string, id: string): Capture {
  const item = readInboxItem(vault, id);
  if (!item || item.kind !== 'capture') throw new NyxError('errors.queueMissing', { id });
  return toCapture(item);
}

function describeError(error: unknown): string {
  if (error instanceof NyxError) return t(error.key, error.values);
  return error instanceof Error ? error.message : String(error);
}

async function readContent(vault: string, capture: Capture): Promise<{ title: string; body: string }> {
  if (capture.type === 'link' && capture.url) {
    const page = await readWebPage(capture.url);
    return { title: page.title, body: (await summarizeText(page.title, page.text)).summary };
  }
  const file = capture.file ? join(vault, capture.file) : null;
  return { title: capture.title, body: await describeMedia({ type: capture.type, file, url: capture.url }) };
}

// Runs after the capture is saved, so a slow page or video never blocks the person who captured it.
export async function processCapture(vault: string, id: string): Promise<Capture> {
  const capture = requireCapture(vault, id);
  if (capture.type === 'text') return capture;
  updateInboxItem(vault, id, { extra: { status: 'working', error: '' } });
  try {
    const content = await readContent(vault, capture);
    const project = capture.project ?? guessProject(vault, `${content.title}\n${content.body}`);
    updateInboxItem(vault, id, { ...content, project, extra: { status: 'ready' } });
  } catch (error) {
    // Media nobody can read yet keeps waiting, so adding a key later is enough to finish it.
    const isWaiting = error instanceof NyxError && error.key === 'errors.noMediaReader';
    updateInboxItem(vault, id, { extra: { status: isWaiting ? 'waiting' : 'failed', error: describeError(error) } });
  }
  return requireCapture(vault, id);
}

export function listCaptures(vault: string): Capture[] {
  return listInboxItems(vault)
    .filter((item) => item.kind === 'capture')
    .map(toCapture)
    .sort((left, right) => right.captured.localeCompare(left.captured));
}

export function editCapture(vault: string, id: string, changes: { title: string; body: string; tags: string; project: string | null }): Capture {
  requireCapture(vault, id);
  updateInboxItem(vault, id, { title: changes.title, body: changes.body, project: changes.project, extra: { tags: changes.tags } });
  return requireCapture(vault, id);
}
