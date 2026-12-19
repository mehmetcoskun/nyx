import { foldText } from '#src/text/fold-text';

const STEM_LENGTH = 5;
const MIN_TERM_LENGTH = 2;
const MAX_TERMS = 8;

// Folded words that carry no topic; Turkish and English since a vault may be either.
const STOPWORDS = new Set([
  've',
  'veya',
  'ile',
  'icin',
  'ama',
  'bir',
  'bu',
  'su',
  'o',
  'de',
  'da',
  'ki',
  'mi',
  'mu',
  'ne',
  'nasil',
  'neden',
  'gibi',
  'daha',
  'cok',
  'en',
  'ben',
  'sen',
  'biz',
  'siz',
  'bana',
  'beni',
  'benim',
  'sana',
  'bunu',
  'sunu',
  'olan',
  'olsun',
  'var',
  'yok',
  'evet',
  'hayir',
  'simdi',
  'sonra',
  'the',
  'and',
  'or',
  'for',
  'with',
  'a',
  'an',
  'of',
  'to',
  'in',
  'on',
  'is',
  'are',
  'it',
  'this',
  'that',
  'what',
  'how',
  'why',
  'me',
  'my',
]);

export function extractTerms(query: string): string[] {
  const words = foldText(query)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= MIN_TERM_LENGTH && !STOPWORDS.has(word));
  return [...new Set(words)].slice(0, MAX_TERMS);
}

// Turkish adds suffixes freely ("kurallarimi"), so long words are matched by their first letters.
export function stemTerm(term: string): string {
  return term.slice(0, STEM_LENGTH);
}

export function toMatchExpression(terms: string[]): string {
  return [...new Set(terms.map(stemTerm))].map((stem) => `"${stem}"*`).join(' OR ');
}
