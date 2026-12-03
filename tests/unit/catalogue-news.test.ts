import { describe, expect, it } from 'vitest';
import {
  featureNewest,
  NEW_FOR_DAYS,
  newestApp,
} from '../../src/lib/catalogue-news';

const apps = [
  { slug: 'plan-b', publishedAt: '2026-11-17' },
  { slug: 'receta-a-medida', publishedAt: '2026-11-29' },
  { slug: 'sopesa', publishedAt: '2026-12-02' },
];
const at = (iso: string) => new Date(iso);

describe('the newest app badge', () => {
  it('goes to the latest publication for 30 days', () => {
    expect(NEW_FOR_DAYS).toBe(30);
    expect(newestApp(apps, at('2026-12-03T12:00:00Z'))).toEqual({
      slug: 'sopesa',
      until: '2027-01-01',
    });
    expect(newestApp(apps, at('2026-12-31T23:59:59Z'))?.slug).toBe('sopesa');
  });

  it('expires on its own after the window', () => {
    expect(newestApp(apps, at('2027-01-01T00:00:00Z'))).toBeNull();
  });

  it('moves to a later publication automatically', () => {
    const later = [...apps, { slug: 'next', publishedAt: '2026-12-20' }];
    expect(newestApp(later, at('2026-12-21T00:00:00Z'))).toEqual({
      slug: 'next',
      until: '2027-01-19',
    });
  });

  it('keeps the registry order on a tie and ignores undated apps', () => {
    const tie = [
      { slug: 'a', publishedAt: '2026-12-02' },
      { slug: 'b', publishedAt: '2026-12-02' },
      { slug: 'c' },
    ];
    expect(newestApp(tie, at('2026-12-03T00:00:00Z'))?.slug).toBe('a');
    expect(newestApp([{ slug: 'c' }], at('2026-12-03T00:00:00Z'))).toBeNull();
  });

  it('puts the new app first and leaves the rest in order', () => {
    const { apps: ordered, newApp } = featureNewest(
      apps,
      at('2026-12-03T00:00:00Z'),
    );
    expect(newApp?.slug).toBe('sopesa');
    expect(ordered.map((app) => app.slug)).toEqual([
      'sopesa',
      'plan-b',
      'receta-a-medida',
    ]);
    expect(featureNewest(apps, at('2027-02-01T00:00:00Z')).apps).toBe(apps);
  });
});
