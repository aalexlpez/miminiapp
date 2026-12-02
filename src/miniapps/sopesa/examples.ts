import { fromData, type Decision, type DecisionData } from './domain/decision';

export const starterIds = ['mudanza', 'trabajo', 'laptop'] as const;
export type StarterId = (typeof starterIds)[number];

export interface Starter {
  readonly question: string;
  readonly options: readonly string[];
  readonly criteria: readonly string[];
}

export interface ExampleSet {
  /** The worked example: same dilemma as the `mudanza` starter, fully rated. */
  readonly full: DecisionData;
  readonly starters: Readonly<Record<StarterId, Starter>>;
}

/** Starters fill names only: importances and ratings belong to the person. */
export const starterDecision = (starter: Starter): Decision =>
  fromData({
    question: starter.question,
    options: starter.options,
    criteria: starter.criteria.map((name) => ({ name, weight: null })),
    ratings: [],
  });

/**
 * `?ejemplo=` contract (ADR-MMA-027): only these fixed ids, never personal data.
 * `mudanza` opens the full example; the others open their starter.
 */
export function exampleFromParam(
  value: string | null,
  examples: ExampleSet,
): Decision | null {
  if (value === 'mudanza') return fromData(examples.full);
  if (value === 'trabajo' || value === 'laptop')
    return starterDecision(examples.starters[value]);
  return null;
}

/** Strings only, so translation parity can check the example copy. */
export const exampleCopy = (examples: ExampleSet) => ({
  full: {
    question: examples.full.question,
    options: [...examples.full.options],
    criteria: examples.full.criteria.map(({ name }) => name),
  },
  starters: Object.fromEntries(
    starterIds.map((id) => {
      const { question, options, criteria } = examples.starters[id];
      return [id, { question, options: [...options], criteria: [...criteria] }];
    }),
  ),
});
