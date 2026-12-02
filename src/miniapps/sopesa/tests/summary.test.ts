import { describe, expect, it } from 'vitest';
import { validateTranslationParity } from '../../../i18n/validation';
import { evaluate, fromData, progress, setQuestion } from '../domain/decision';
import { exampleCopy, exampleFromParam, starterIds } from '../examples';
import * as en from '../i18n/en';
import * as es from '../i18n/es';
import { scoreFormatter, summaryText } from '../summary';

const dictionaries = { es, en } as const;

function summary(
  locale: 'es' | 'en',
  decision = fromData(dictionaries[locale].examples.full),
) {
  const result = evaluate(decision);
  if (!result) throw new Error('expected a result');
  return summaryText(
    decision,
    result,
    dictionaries[locale].labels.summary,
    scoreFormatter(locale),
  );
}

describe('Sopesa copy and examples', () => {
  it('has the same labels and example copy in both languages', () => {
    expect(() => validateTranslationParity(es.labels, en.labels)).not.toThrow();
    expect(() =>
      validateTranslationParity(
        exampleCopy(es.examples),
        exampleCopy(en.examples),
      ),
    ).not.toThrow();
    expect(es.labels.weights).toHaveLength(5);
    expect(en.labels.ratings).toHaveLength(5);
    expect(es.labels.gut).toHaveLength(3);
  });

  it('keeps the full example identical in numbers across languages', () => {
    expect(en.examples.full.ratings).toEqual(es.examples.full.ratings);
    expect(en.examples.full.criteria.map((c) => c.weight)).toEqual(
      es.examples.full.criteria.map((c) => c.weight),
    );
  });

  it.each(starterIds)('starts %s with names only', (id) => {
    const decision = exampleFromParam(id, es.examples);
    if (id === 'mudanza') {
      expect(decision && progress(decision).complete).toBe(true);
      return;
    }
    expect(decision?.criteria.every((c) => c.weight === null)).toBe(true);
    expect(decision?.ratings).toEqual({});
    expect(decision && progress(decision).missing).toBeGreaterThan(0);
  });

  it.each([null, '', 'Mudanza', 'mudanza ', '../x', 'completo'])(
    'ignores the unknown example %j',
    (value) => {
      expect(exampleFromParam(value, es.examples)).toBeNull();
    },
  );
});

describe('Sopesa summary', () => {
  it('writes the Spanish summary exactly as specified', () => {
    expect(summary('es')).toBe(
      [
        '¿Me mudo o no?',
        '',
        '1. Mudarme — 58',
        '2. Quedarme — 56',
        '',
        'A favor: Tiempo de traslado. En contra: Barrio.',
        'Resultado ajustado.',
        '',
        'Hecho con Sopesa · MiMiniApp',
      ].join('\n'),
    );
  });

  it('writes the English summary and omits an empty question', () => {
    const decision = setQuestion(fromData(en.examples.full), '  ');
    expect(summary('en', decision)).toBe(
      [
        '1. Move — 58',
        '2. Stay — 56',
        '',
        'In favor: Commute time. Against: Neighborhood.',
        'Close result.',
        '',
        'Made with Weigh It Up · MiMiniApp',
      ].join('\n'),
    );
  });

  it('shares numbers on a tie and says nothing against when nothing is', () => {
    const tie = fromData({
      question: 'X',
      options: ['A', 'B'],
      criteria: [{ name: 'C', weight: 2 }],
      ratings: [[3, 3]],
    });
    expect(summary('es', tie)).toBe(
      [
        'X',
        '',
        '1. A — 50\n1. B — 50',
        '',
        'Empate.',
        '',
        'Hecho con Sopesa · MiMiniApp',
      ].join('\n'),
    );
    const firm = fromData({
      question: '',
      options: ['A', 'B'],
      criteria: [{ name: 'C', weight: 2 }],
      ratings: [[5, 1]],
    });
    expect(summary('es', firm)).toBe(
      [
        '1. A — 100',
        '2. B — 0',
        '',
        'A favor: C. En contra: nada.',
        'Resultado firme.',
        '',
        'Hecho con Sopesa · MiMiniApp',
      ].join('\n'),
    );
  });

  it('formats decimals with the language separator', () => {
    const format = scoreFormatter('es');
    expect(format({ display: 57.6, decimals: 1 })).toBe('57,6');
    expect(scoreFormatter('en')({ display: 57.6, decimals: 1 })).toBe('57.6');
  });
});
