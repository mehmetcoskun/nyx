import { buildPack } from '#src/bridge/build-pack';
import { NyxError } from '#src/cli/nyx-error';
import { importNotes } from '#src/transfer/import-notes';
import { parseNoteBlocks } from '#src/transfer/note-blocks';
import { readBody, requireText } from './request-body';

type Context = { vault: string; request: Request; url: URL };

export function bridgePack({ vault, url }: Context): unknown {
  const project = url.searchParams.get('project');
  return buildPack(vault, project && project.length > 0 ? project : null);
}

export async function bridgePreview({ request }: Context): Promise<unknown> {
  return { blocks: parseNoteBlocks(requireText(await readBody(request), 'text')) };
}

// Imported notes are tagged, so they wait in the approval queue until the owner confirms them.
export async function bridgeImport({ vault, request }: Context): Promise<unknown> {
  const blocks = parseNoteBlocks(requireText(await readBody(request), 'text'));
  if (blocks.length === 0) throw new NyxError('errors.noBlocks');
  return { saved: importNotes(vault, blocks).length };
}
