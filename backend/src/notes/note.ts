import type { NoteType } from '#src/vault/layout';

export type Note = {
  path: string;
  title: string;
  type: NoteType;
  tags: string[];
  project: string | null;
  isPrivate: boolean;
  updated: string;
  body: string;
};
