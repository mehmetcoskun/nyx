import { describe, expect, it } from 'vitest';
import { formatMarkdown, parseMarkdown } from '#src/notes/frontmatter';

describe('frontmatter', () => {
  it('reads text and inline lists', () => {
    const { data, body } = parseMarkdown('---\ntype: decision\ntags: [a, "b c"]\n---\n# Title\n');
    expect(data).toEqual({ type: 'decision', tags: ['a', 'b c'] });
    expect(body).toBe('# Title\n');
  });

  it('treats a file without a closing fence as plain body', () => {
    expect(parseMarkdown('---\ntype: x\n# no end').data).toEqual({});
  });

  it('drops empty values when writing', () => {
    expect(formatMarkdown({ type: 'note', project: '', tags: [] }, 'body')).toBe('---\ntype: note\n---\nbody');
  });
});
