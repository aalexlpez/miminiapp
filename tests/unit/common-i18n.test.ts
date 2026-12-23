import { describe, expect, it } from 'vitest';
import { common, getCommon } from '../../src/i18n/common';
import { validateTranslationParity } from '../../src/i18n/validation';

describe('required platform translations', () => {
  it('provides complete ES/EN dictionaries without missing required keys', () => {
    expect(() => validateTranslationParity(common.es, common.en)).not.toThrow();
    expect(getCommon('es').navigation.catalogue).toBe('Catálogo');
    expect(getCommon('en').navigation.catalogue).toBe('Catalogue');
  });

  it.each([
    [{ title: '' }, { title: 'Complete' }],
    [{ title: 'Complete' }, { title: ' ' }],
    [{ title: 'Complete' }, {}],
    [{ title: 'Complete' }, { title: 'Complete', unexpected: 'Extra' }],
    [{ lines: [] }, { lines: ['Complete'] }],
    [{ lines: [' '] }, { lines: ['Complete'] }],
    [{ lines: ['Complete'] }, { lines: [] }],
    [{ lines: ['Complete'] }, { lines: [' '] }],
    [{ lines: ['Complete'] }, { lines: [42] }],
    [{ nested: { title: 'Complete' } }, { nested: null }],
  ])(
    'rejects missing, empty or malformed required copy in either locale',
    (es, en) => {
      expect(() => validateTranslationParity(es, en)).toThrow();
    },
  );

  it('allows locale-specific line wrapping without changing required keys', () => {
    expect(() =>
      validateTranslationParity(
        { lines: ['Ideas que se', 'vuelven'] },
        { lines: ['Ideas become'] },
      ),
    ).not.toThrow();
  });

  it('names the footer links to the institutional pages in each locale', () => {
    expect(getCommon('es').footer.links).toEqual({
      privacy: 'Privacidad',
      legal: 'Aviso legal',
      credits: 'Créditos',
    });
    expect(getCommon('en').footer.links).toEqual({
      privacy: 'Privacy',
      legal: 'Legal notice',
      credits: 'Credits',
    });
  });

  it('tells, where «El proyecto» leads, what the project is (PL-01)', () => {
    expect(getCommon('es').footer.description).toBe(
      'MiMiniApp es un proyecto personal: herramientas pequeñas y gratuitas para resolver, explorar y jugar. No necesitas cuenta, y lo que escribes, eliges o subes se procesa en tu navegador y no se envía a nuestros servidores.',
    );
    expect(getCommon('en').footer.description).toBe(
      'MiMiniApp is a personal project: small, free tools to solve, explore and play. You don’t need an account, and what you type, choose or upload is processed in your browser and isn’t sent to our servers.',
    );
  });

  it('includes useful copy for zero and populated catalogues in each locale', () => {
    for (const copy of Object.values(common)) {
      expect(copy.hero.emptyLead).not.toBe(copy.hero.populatedLead);
      expect(copy.catalogue.emptyDescription).toBeTruthy();
      expect(copy.catalogue.open).toBeTruthy();
    }
  });
});
