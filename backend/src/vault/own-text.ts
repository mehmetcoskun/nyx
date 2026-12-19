import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { withoutTitle } from '#src/context/context-budget';
import { LANGUAGE_NAMES, t } from '#src/locales/translate';
import { parseMarkdown } from '#src/notes/frontmatter';

// An untouched starter file says nothing about the person; the vault may have been made in another language.
export function ownText(vault: string, file: string, templateKey: string): string {
  const path = join(vault, file);
  if (!existsSync(path)) return '';
  const body = withoutTitle(parseMarkdown(readFileSync(path, 'utf8')).body).trim();
  const isTemplate = Object.keys(LANGUAGE_NAMES).some((lng) => body === withoutTitle(t(templateKey, { lng })).trim());
  return isTemplate ? '' : body;
}
