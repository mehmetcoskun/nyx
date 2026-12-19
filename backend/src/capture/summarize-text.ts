import { getLanguage } from '#src/locales/translate';
import { chat, hasOpenRouter, modelFor } from '#src/openrouter/openrouter-client';

// Cheap, quick and good in Turkish; NYX_TEXT_MODEL in backend/.env picks another.
const DEFAULT_TEXT_MODEL = 'anthropic/claude-haiku-5.5';
const MAX_INPUT_CHARS = 60_000;
const FALLBACK_CHARS = 1200;
const LANGUAGE_NAMES = { en: 'English', tr: 'Turkish' };

// Whole paragraphs up to a length, so the stand-in summary never stops mid-sentence.
function firstParagraphs(text: string): string {
  const kept: string[] = [];
  let length = 0;
  for (const paragraph of text.split('\n')) {
    if (kept.length > 0 && length + paragraph.length > FALLBACK_CHARS) break;
    kept.push(paragraph);
    length += paragraph.length;
  }
  return kept.join('\n\n');
}

// Without an OpenRouter key the opening paragraphs stand in for a summary, so capturing still works offline.
export async function summarizeText(title: string, text: string): Promise<{ summary: string; isModel: boolean }> {
  if (!hasOpenRouter() || text.trim().length === 0) return { summary: firstParagraphs(text), isModel: false };
  const prompt = [
    `Summarize this page for a developer's personal notes, in ${LANGUAGE_NAMES[getLanguage()]}.`,
    'Write 3 to 6 short bullet points with the facts worth remembering, then one line starting with "→" on why it might matter. No preamble.',
    `Title: ${title}`,
    text.slice(0, MAX_INPUT_CHARS),
  ].join('\n\n');
  const summary = await chat(modelFor('NYX_TEXT_MODEL', DEFAULT_TEXT_MODEL), [{ role: 'user', content: prompt }]);
  return { summary: summary || firstParagraphs(text), isModel: summary.length > 0 };
}
