import { describe, expect, it } from 'vitest';
import { getLegal, legal } from '../../src/i18n/legal';
import { validateTranslationParity } from '../../src/i18n/validation';
import {
  equivalentPath,
  institutionalPageIds,
  institutionalPages,
  institutionalPath,
  locales,
} from '../../src/lib/locales';
import {
  hasPending,
  parseBlocks,
  parseInline,
  resolveHref,
} from '../../src/lib/rich-text';

describe('institutional page routes (ADR-MMA-030)', () => {
  it('builds translated trailing-slash paths outside /apps/', () => {
    expect(institutionalPath('es', 'privacy')).toBe('/es/privacidad/');
    expect(institutionalPath('en', 'privacy')).toBe('/en/privacy/');
    expect(institutionalPath('es', 'legal')).toBe('/es/aviso-legal/');
    expect(institutionalPath('en', 'legal')).toBe('/en/legal-notice/');
    expect(institutionalPath('es', 'credits')).toBe('/es/creditos/');
    expect(institutionalPath('en', 'credits')).toBe('/en/credits/');
    for (const locale of locales)
      for (const id of institutionalPageIds)
        expect(institutionalPath(locale, id)).not.toContain('/apps/');
  });

  it('keeps slugs unique and distinct from reserved segments', () => {
    for (const locale of locales) {
      const slugs = institutionalPageIds.map(
        (id) => institutionalPages[id][locale],
      );
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const slug of slugs) {
        expect(slug).toMatch(/^[a-z]+(?:-[a-z]+)*$/);
        expect(['apps', ...locales]).not.toContain(slug);
      }
    }
  });

  it('switches language to the equivalent page', () => {
    expect(equivalentPath('en', undefined, 'privacy')).toBe('/en/privacy/');
    expect(equivalentPath('es', undefined, 'legal')).toBe('/es/aviso-legal/');
    expect(equivalentPath('es')).toBe('/es/');
    expect(equivalentPath('en', 'slug', 'credits')).toBe('/en/apps/slug/');
  });
});

describe('institutional page copy', () => {
  it('has complete Spanish and English copy', () => {
    expect(() => validateTranslationParity(legal.es, legal.en)).not.toThrow();
  });

  it('keeps the same sections and block structure in both languages', () => {
    const shape = (body: readonly string[]) =>
      body.map((block) =>
        block.startsWith('- ') ? 'item' : block.startsWith('{{') ? block : 'p',
      );
    for (const id of institutionalPageIds) {
      const es = Object.entries(legal.es[id].sections);
      const en = Object.entries(legal.en[id].sections);
      expect(en.map(([key]) => key)).toEqual(es.map(([key]) => key));
      es.forEach(([key, section], index) =>
        expect(shape(en[index]?.[1].body ?? []), `${id}.${key}`).toEqual(
          shape(section.body),
        ),
      );
    }
  });

  it('parses every block and link of every page', () => {
    for (const locale of locales)
      for (const id of institutionalPageIds) {
        const tables = id === 'privacy' ? ['storage', 'history'] : [];
        for (const section of Object.values(getLegal(locale)[id].sections))
          expect(() => parseBlocks(section.body, locale, tables)).not.toThrow();
      }
  });

  it('never promises zero data and states the PRIV-01 commitments', () => {
    const text = JSON.stringify(legal).toLowerCase();
    for (const phrase of [
      'no almacenamos',
      'cero datos',
      'ningún dato',
      'we store no',
      'zero data',
      'no data at all',
    ])
      expect(text).not.toContain(phrase);
    expect(text).toContain('cloudflare');
  });

  it('discloses the usage measurement and its limits (ADR-MMA-012)', () => {
    const analytics = {
      es: [
        'Cloudflare Web Analytics',
        'no usa cookies ni guarda nada en tu dispositivo',
        '**Qué no mide:** lo que escribes, eliges o subes',
      ],
      en: [
        'Cloudflare Web Analytics',
        'doesn’t use cookies or store anything on your device',
        '**What it doesn’t measure:** what you type, choose or upload',
      ],
    };
    for (const locale of locales) {
      const { sections } = getLegal(locale).privacy;
      const text = JSON.stringify(sections.analytics);
      for (const phrase of analytics[locale]) expect(text).toContain(phrase);
      expect(JSON.stringify(sections)).not.toMatch(
        /ni analítica|no medimos|or analytics|don’t measure visits/i,
      );
    }
  });

  it('publishes the owner details chosen by the owner and keeps the date pending (PEND-017)', () => {
    for (const locale of locales) {
      const copy = getLegal(locale);
      const owner = JSON.stringify(copy.legal.sections.owner);
      expect(hasPending(owner)).toBe(false);
      expect(owner).toContain('Alexander López');
      expect(owner).toContain('aalexlpez@gmail.com');
      expect(owner).toContain('Zaragoza');
      expect(hasPending(JSON.stringify(copy.privacy.sections.controller))).toBe(
        false,
      );
      expect(hasPending(copy.privacy.updated ?? '')).toBe(true);
    }
  });
});

describe('light markup', () => {
  it('turns markup into tokens without raw HTML', () => {
    expect(
      parseInline(
        '**Bold** and `code`, [aviso](page:legal), [web](https://www.aepd.es/) <b>x</b> [PENDIENTE: NIF]',
        'es',
      ),
    ).toEqual([
      { kind: 'strong', text: 'Bold' },
      { kind: 'text', text: ' and ' },
      { kind: 'code', text: 'code' },
      { kind: 'text', text: ', ' },
      {
        kind: 'link',
        text: 'aviso',
        href: '/es/aviso-legal/',
        external: false,
      },
      { kind: 'text', text: ', ' },
      {
        kind: 'link',
        text: 'web',
        href: 'https://www.aepd.es/',
        external: true,
      },
      { kind: 'text', text: ' <b>x</b> ' },
      { kind: 'pending', text: '[PENDIENTE: NIF]' },
    ]);
  });

  it('groups consecutive list items and places known tables only', () => {
    expect(
      parseBlocks(['Intro', '- a', '- b', '{{storage}}', 'End'], 'en', [
        'storage',
      ]).map((block) => block.kind),
    ).toEqual(['paragraph', 'list', 'table', 'paragraph']);
    expect(() => parseBlocks(['{{unknown}}'], 'en', ['storage'])).toThrow();
  });

  it('rejects unknown pages and unsafe links', () => {
    expect(() => resolveHref('page:missing', 'es')).toThrow();
    expect(() => resolveHref('javascript:alert(1)', 'es')).toThrow();
    expect(() => resolveHref('http://example.com', 'es')).toThrow();
    expect(() => resolveHref('//example.com', 'es')).toThrow();
    expect(resolveHref('/fonts/DMSans-OFL.txt', 'en')).toEqual({
      href: '/fonts/DMSans-OFL.txt',
      external: false,
    });
  });
});
