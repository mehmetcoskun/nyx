import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';
import { NyxError } from '#src/cli/nyx-error';

export type WebPage = { title: string; text: string };

const FETCH_TIMEOUT_MS = 20_000;
const MAX_PAGE_BYTES = 5_000_000;
const HTML_TYPE = 'text/html';
const BLOCKS = 'p, li, h1, h2, h3, h4, h5, h6, pre, blockquote, tr, br, div';

function cleanText(text: string): string {
  return text
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

// textContent runs paragraphs together, so each block is given its own line before the text is taken.
function blockText(html: string): string {
  const { document } = parseHTML(`<html><body>${html}</body></html>`);
  for (const block of document.querySelectorAll(BLOCKS)) block.after('\n');
  return document.body?.textContent ?? '';
}

// Readability keeps the article and drops menus, ads and footers, like a browser's reader view.
function extractPage(html: string, url: string): WebPage {
  const { document } = parseHTML(html);
  const fallbackTitle = document.querySelector('title')?.textContent?.trim() || new URL(url).hostname;
  const article = new Readability(document).parse();
  const text = cleanText(blockText(article?.content ?? document.body?.innerHTML ?? ''));
  return { title: article?.title?.trim() || fallbackTitle, text };
}

export async function readWebPage(url: string): Promise<WebPage> {
  const response = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'Nyx (local notes)' }, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!response.ok) throw new NyxError('errors.pageFailed', { detail: `${response.status} ${response.statusText}` });
  const type = response.headers.get('content-type') ?? '';
  const body = await response.text();
  if (body.length > MAX_PAGE_BYTES) throw new NyxError('errors.pageTooLarge');
  if (!type.includes(HTML_TYPE)) return { title: new URL(url).pathname.split('/').pop() || url, text: cleanText(body) };
  return extractPage(body, url);
}
