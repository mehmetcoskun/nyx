import { describe, expect, it } from 'vitest';
import { slugify } from '#src/text/slugify';

describe('slugify', () => {
  it('folds Turkish letters the same way whether they come composed or decomposed', () => {
    const name = 'Furkan Coşkun Tuğçe Hüsna İzmir';
    expect(slugify(name.normalize('NFD'))).toBe(slugify(name));
    expect(slugify(name)).toBe('furkan-coskun-tugce-husna-izmir');
  });
});
