import { describe, expect, it } from 'vitest';
import { evaluate, fromData, type Level } from '../domain/decision';
import {
  canOpen,
  criterionComplete,
  firstOpenStep,
  nextOpenCriterion,
  provisional,
} from '../domain/flow';
import { starterDecision, starterIds } from '../examples';
import * as en from '../i18n/en';
import * as es from '../i18n/es';

const decide = (
  options: string[],
  weights: (Level | null)[],
  ratings: Level[][] = [],
) =>
  fromData({
    question: '',
    options,
    criteria: weights.map((weight, index) => ({
      name: `C${index + 1}`,
      weight,
    })),
    ratings,
  });

describe('Sopesa guided flow (ficha v03, D-G4)', () => {
  it.each([
    ['nothing yet', decide([], []), 0],
    ['one option', decide(['A'], []), 0],
    ['two options, no criteria', decide(['A', 'B'], []), 1],
    ['a criterion without importance', decide(['A', 'B'], [3, null]), 1],
    ['a rating missing', decide(['A', 'B'], [3, 2], [[4, 2]]), 2],
    [
      'everything rated',
      decide(
        ['A', 'B'],
        [3, 2],
        [
          [4, 2],
          [1, 5],
        ],
      ),
      3,
    ],
    ['everything rated but one option short', decide(['A'], [3], [[4]]), 0],
  ] as const)(
    'opens the first step still missing something: %s',
    (_, decision, step) => {
      expect(firstOpenStep(decision)).toBe(step);
    },
  );

  // Where Sopesa opens (G4): from what the person brings, never a stored step.
  it.each(
    (['es', 'en'] as const).flatMap((locale) => {
      const { examples } = locale === 'es' ? es : en;
      return [
        [locale, 'the full example', 3, fromData(examples.full)] as const,
        ...starterIds.map(
          (id) =>
            [
              locale,
              `the “${id}” starter`,
              1,
              starterDecision(examples.starters[id]),
            ] as const,
        ),
      ];
    }),
  )('%s: %s opens on step %i', (_, __, step, decision) => {
    expect(firstOpenStep(decision)).toBe(step);
  });

  it('lets every step up to the first open one be visited', () => {
    const decision = decide(['A', 'B'], [3, 2], [[4, 2]]);
    expect([0, 1, 2, 3].map((step) => canOpen(decision, step as 0))).toEqual([
      true,
      true,
      true,
      false,
    ]);
  });

  it('needs importance and every rating to call a criterion complete', () => {
    const rated = decide(['A', 'B'], [null, 2], [[4, 2], [3]]);
    const [first, second] = rated.criteria;
    expect(first && criterionComplete(rated, first)).toBe(false);
    expect(second && criterionComplete(rated, second)).toBe(false);
    const done = decide(['A', 'B'], [1], [[4, 2]]);
    expect(done.criteria[0] && criterionComplete(done, done.criteria[0])).toBe(
      true,
    );
  });

  it('finds the next criterion to rate, wrapping around, or none', () => {
    const decision = decide(['A', 'B'], [3, 3, 3], [[4, 2], [], [5, 1]]);
    expect(nextOpenCriterion(decision)).toBe(1);
    expect(nextOpenCriterion(decision, 2)).toBe(1);
    const complete = decide(['A', 'B'], [3], [[4, 2]]);
    expect(nextOpenCriterion(complete)).toBe(-1);
    expect(nextOpenCriterion(decide(['A', 'B'], []))).toBe(-1);
  });

  it('ranks “so far” over the complete criteria only (D-G1)', () => {
    const partial = decide(['A', 'B'], [5, 1], [[5, 1], [1]]);
    const soFar = provisional(partial);
    expect(soFar?.scores.map((score) => score.display)).toEqual(
      evaluate(decide(['A', 'B'], [5], [[5, 1]]))?.scores.map(
        (score) => score.display,
      ),
    );
    expect(soFar?.scores[0]?.optionId).toBe(partial.options[0]?.id);
  });

  it('has no “so far” before a criterion is complete or once all are', () => {
    expect(provisional(decide(['A'], [5], [[5]]))).toBeNull();
    expect(provisional(decide(['A', 'B'], [5, 1], [[5], [1]]))).toBeNull();
    expect(provisional(decide(['A', 'B'], [5], [[5, 1]]))).toBeNull();
  });
});
