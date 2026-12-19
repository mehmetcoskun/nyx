import { createCapture, editCapture, listCaptures, processCapture, requireCapture } from '#src/capture/captures';
import { NyxError } from '#src/cli/nyx-error';
import { listMarkdownFiles } from '#src/notes/note-files';
import { readNote } from '#src/notes/read-note';
import { NOTE_FOLDERS } from '#src/vault/layout';
import { optionalText, readBody, requireText } from './request-body';

type Context = { vault: string; request: Request };

const UPLOAD_LIMIT_BYTES = 200_000_000;

function projectTitles(vault: string): string[] {
  return listMarkdownFiles(vault)
    .filter((path) => path.startsWith(`${NOTE_FOLDERS.project}/`))
    .map((path) => readNote(vault, path).title)
    .sort((left, right) => left.localeCompare(right));
}

// Reading a page happens after the answer, so the list shows the capture at once and fills in when it is read.
function startReading(vault: string, id: string): void {
  void processCapture(vault, id);
}

export function captureList({ vault }: Context): unknown {
  return { captures: listCaptures(vault), projects: projectTitles(vault) };
}

export async function captureNew({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  const capture = createCapture(vault, { input: requireText(body, 'input'), project: optionalText(body, 'project') });
  startReading(vault, capture.id);
  return capture;
}

export async function captureUpload({ vault, request }: Context): Promise<unknown> {
  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) throw new NyxError('errors.missingField', { field: 'file' });
  if (file.size > UPLOAD_LIMIT_BYTES) throw new NyxError('errors.fileTooLarge');
  const project = form.get('project');
  const upload = { name: file.name, data: new Uint8Array(await file.arrayBuffer()) };
  const capture = createCapture(vault, { input: '', project: typeof project === 'string' && project.length > 0 ? project : null, upload });
  startReading(vault, capture.id);
  return capture;
}

export async function captureEdit({ vault, request }: Context): Promise<unknown> {
  const body = await readBody(request);
  return editCapture(vault, requireText(body, 'id'), {
    title: requireText(body, 'title'),
    body: requireText(body, 'body'),
    tags: optionalText(body, 'tags') ?? '',
    project: optionalText(body, 'project'),
  });
}

export async function captureRetry({ vault, request }: Context): Promise<unknown> {
  const id = requireText(await readBody(request), 'id');
  requireCapture(vault, id);
  startReading(vault, id);
  return { isStarted: true };
}
