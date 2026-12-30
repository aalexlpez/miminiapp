import { describe, expect, it } from 'vitest';
import { featureNewest, newestApp } from '../../src/lib/catalogue-news';

const apps = [
  { slug: 'plan-b', publishedAt: '2026-11-17' },
  { slug: 'receta-a-medida', publishedAt: '2026-11-29' },
  { slug: 'sopesa', publishedAt: '2026-12-02' },
];

describe('the newest app badge', () => {
  it('goes to the latest publication, however old it is', () => {
    expect(newestApp(apps)).toBe('sopesa');
    expect(newestApp([{ slug: 'old', publishedAt: '2020-01-01' }])).toBe('old');
  });

  it('moves to a later publication automatically', () => {
    const later = [{ slug: 'next', publishedAt: '2026-12-20' }, ...apps];
    expect(newestApp(later)).toBe('next');
  });

  it('keeps the registry order on a tie and ignores undated apps', () => {
    const tie = [
      { slug: 'c' },
      { slug: 'a', publishedAt: '2026-12-02' },
      { slug: 'b', publishedAt: '2026-12-02' },
    ];
    expect(newestApp(tie)).toBe('a');
    expect(newestApp([{ slug: 'c' }])).toBeNull();
    expect(newestApp([])).toBeNull();
  });

  it('puts the newest app first and leaves the rest in order', () => {
    const { apps: ordered, newest } = featureNewest(apps);
    expect(newest).toBe('sopesa');
    expect(ordered.map((app) => app.slug)).toEqual([
      'sopesa',
      'plan-b',
      'receta-a-medida',
    ]);
    const undated = [{ slug: 'b' }, { slug: 'a' }];
    expect(featureNewest(undated)).toEqual({ apps: undated, newest: null });
  });
});
