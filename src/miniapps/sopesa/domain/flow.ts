// Ficha v03: the guided flow derived from the decision, never stored (D-G4).
import {
  evaluate,
  ratingKey,
  type Criterion,
  type Decision,
  type Result,
} from './decision';

export type Step = 0 | 1 | 2 | 3;
export const steps: readonly Step[] = [0, 1, 2, 3];

/** A criterion with its importance and every option rated. */
export const criterionComplete = (decision: Decision, criterion: Criterion) =>
  criterion.weight !== null &&
  decision.options.every(
    (option) =>
      decision.ratings[ratingKey(option.id, criterion.id)] !== undefined,
  );

/** Options → Importance → Rate → Result: the first one still missing something. */
export function firstOpenStep(decision: Decision): Step {
  if (decision.options.length < 2) return 0;
  if (
    decision.criteria.length === 0 ||
    decision.criteria.some((criterion) => criterion.weight === null)
  )
    return 1;
  if (
    decision.criteria.some(
      (criterion) => !criterionComplete(decision, criterion),
    )
  )
    return 2;
  return 3;
}

/** A step can be opened once every step before it is complete. */
export const canOpen = (decision: Decision, step: Step) =>
  step <= firstOpenStep(decision);

/** Index of the next criterion still missing a rating, wrapping; -1 if none. */
export function nextOpenCriterion(decision: Decision, from = 0): number {
  const total = decision.criteria.length;
  for (let offset = 0; offset < total; offset += 1) {
    const index = (from + offset) % total;
    const criterion = decision.criteria[index];
    if (criterion && !criterionComplete(decision, criterion)) return index;
  }
  return -1;
}

/**
 * «Hasta ahora» (D-G1): the same scoring over the complete criteria only,
 * while ratings are missing. Null when complete or nothing is complete yet.
 */
export function provisional(decision: Decision): Result | null {
  if (decision.options.length < 2) return null;
  const done = decision.criteria.filter((criterion) =>
    criterionComplete(decision, criterion),
  );
  if (done.length === 0 || done.length === decision.criteria.length)
    return null;
  return evaluate({ ...decision, criteria: done });
}
