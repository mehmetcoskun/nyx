import { describe, expect, it } from 'vitest';
import { extractTerms, toMatchExpression } from '#src/search/query-terms';

describe('query terms', () => {
  it('folds Turkish letters and drops stopwords', () => {
    expect(extractTerms('Bana çalışma kurallarımı göster')).toEqual(['calisma', 'kurallarimi', 'goster']);
  });

  it('matches long words by their stem', () => {
    expect(toMatchExpression(['kurallarimi', 'ab'])).toBe('"kural"* OR "ab"*');
  });
});
