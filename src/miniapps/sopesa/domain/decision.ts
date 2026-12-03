// Pure decision model for Sopesa: no DOM, no copy. Contract: docs/product-specs/sopesa.md.

export type Level = 1 | 2 | 3 | 4 | 5;
export const levels: readonly Level[] = [1, 2, 3, 4, 5];

export const limits = {
  options: 5,
  criteria: 8,
  name: 40,
  question: 80,
} as const;

export interface Item {
  readonly id: string;
  readonly name: string;
}

export interface Criterion extends Item {
  readonly weight: Level | null;
}

export interface Decision {
  readonly question: string;
  readonly options: readonly Item[];
  readonly criteria: readonly Criterion[];
  /** Keyed by ratingKey(optionId, criterionId). */
  readonly ratings: Readonly<Record<string, Level>>;
  /** Next numeric suffix for generated ids. */
  readonly next: number;
}

export const emptyDecision: Decision = {
  question: '',
  options: [],
  criteria: [],
  ratings: {},
  next: 1,
};

export const ratingKey = (optionId: string, criterionId: string) =>
  `${optionId}:${criterionId}`;

export const isLevel = (value: unknown): value is Level =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 1 &&
  value <= 5;

export const length = (text: string) => [...text].length;

/** Trim and collapse inner whitespace; the stored form of a name. */
export const cleanName = (text: string) => text.trim().replace(/\s+/gu, ' ');

/** Comparison key: case and accents do not make two names different. */
export const nameKey = (text: string) =>
  cleanName(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('und');

export type NameError = 'empty' | 'tooLong' | 'duplicate';

export function nameError(
  name: string,
  existing: readonly Item[],
  ignoreId?: string,
): NameError | null {
  const clean = cleanName(name);
  if (!clean) return 'empty';
  if (length(clean) > limits.name) return 'tooLong';
  const key = nameKey(clean);
  return existing.some(
    (item) => item.id !== ignoreId && nameKey(item.name) === key,
  )
    ? 'duplicate'
    : null;
}

export type Change =
  | {
      readonly decision: Decision;
      readonly error?: undefined;
      readonly id?: string;
    }
  | { readonly decision?: undefined; readonly error: NameError | 'limit' };

export function addOption(decision: Decision, name: string): Change {
  if (decision.options.length >= limits.options) return { error: 'limit' };
  const error = nameError(name, decision.options);
  if (error) return { error };
  const id = `o${decision.next}`;
  return {
    id,
    decision: {
      ...decision,
      options: [...decision.options, { id, name: cleanName(name) }],
      next: decision.next + 1,
    },
  };
}

export function addCriterion(
  decision: Decision,
  name: string,
  weight: Level | null = null,
): Change {
  if (decision.criteria.length >= limits.criteria) return { error: 'limit' };
  const error = nameError(name, decision.criteria);
  if (error) return { error };
  const id = `c${decision.next}`;
  return {
    id,
    decision: {
      ...decision,
      criteria: [...decision.criteria, { id, name: cleanName(name), weight }],
      next: decision.next + 1,
    },
  };
}

export function renameItem(
  decision: Decision,
  kind: 'options' | 'criteria',
  id: string,
  name: string,
): Change {
  const items: readonly Item[] = decision[kind];
  const error = nameError(name, items, id);
  if (error) return { error };
  const clean = cleanName(name);
  return kind === 'options'
    ? {
        decision: {
          ...decision,
          options: decision.options.map((item) =>
            item.id === id ? { ...item, name: clean } : item,
          ),
        },
      }
    : {
        decision: {
          ...decision,
          criteria: decision.criteria.map((item) =>
            item.id === id ? { ...item, name: clean } : item,
          ),
        },
      };
}

function withoutRatings(
  ratings: Decision['ratings'],
  keep: (optionId: string, criterionId: string) => boolean,
) {
  return Object.fromEntries(
    Object.entries(ratings).filter(([key]) => {
      const [optionId = '', criterionId = ''] = key.split(':');
      return keep(optionId, criterionId);
    }),
  );
}

export function removeOption(decision: Decision, id: string): Decision {
  return {
    ...decision,
    options: decision.options.filter((item) => item.id !== id),
    ratings: withoutRatings(decision.ratings, (optionId) => optionId !== id),
  };
}

export function removeCriterion(decision: Decision, id: string): Decision {
  return {
    ...decision,
    criteria: decision.criteria.filter((item) => item.id !== id),
    ratings: withoutRatings(
      decision.ratings,
      (_optionId, criterionId) => criterionId !== id,
    ),
  };
}

export const setQuestion = (
  decision: Decision,
  question: string,
): Decision => ({
  ...decision,
  question: [...question].slice(0, limits.question).join(''),
});

export const setWeight = (
  decision: Decision,
  criterionId: string,
  weight: Level,
): Decision => ({
  ...decision,
  criteria: decision.criteria.map((item) =>
    item.id === criterionId ? { ...item, weight } : item,
  ),
});

export const setRating = (
  decision: Decision,
  optionId: string,
  criterionId: string,
  rating: Level,
): Decision => ({
  ...decision,
  ratings: { ...decision.ratings, [ratingKey(optionId, criterionId)]: rating },
});

/** Cells in reading order: criterion by criterion, option by option. */
export function cells(decision: Decision) {
  return decision.criteria.flatMap((criterion) =>
    decision.options.map((option) => ({
      optionId: option.id,
      criterionId: criterion.id,
      key: ratingKey(option.id, criterion.id),
    })),
  );
}

/** The next empty rating after the given one, in reading order. */
export function nextEmptyCell(
  decision: Decision,
  optionId: string,
  criterionId: string,
) {
  const all = cells(decision);
  const start = all.findIndex(
    (cell) => cell.optionId === optionId && cell.criterionId === criterionId,
  );
  const ordered = [
    ...all.slice(start + 1),
    ...all.slice(0, Math.max(start, 0)),
  ];
  return (
    ordered.find((cell) => decision.ratings[cell.key] === undefined) ?? null
  );
}

export interface Progress {
  /** Empty importances plus empty ratings. */
  readonly missing: number;
  readonly enoughOptions: boolean;
  readonly enoughCriteria: boolean;
  readonly complete: boolean;
}

export function progress(decision: Decision): Progress {
  const missing =
    decision.criteria.filter((criterion) => criterion.weight === null).length +
    cells(decision).filter((cell) => decision.ratings[cell.key] === undefined)
      .length;
  const enoughOptions = decision.options.length >= 2;
  const enoughCriteria = decision.criteria.length >= 1;
  return {
    missing,
    enoughOptions,
    enoughCriteria,
    complete: enoughOptions && enoughCriteria && missing === 0,
  };
}

/** An importance override used by the what-if preview and firmness. */
export interface WeightChange {
  readonly criterionId: string;
  readonly weight: Level;
}

export interface Score {
  readonly optionId: string;
  /** Σ w · (r − 1), an exact integer. */
  readonly points: number;
  /** Shared position: 1 + number of options with more points. */
  readonly rank: number;
  /** Rounded 0–100 score; one decimal when needed to tell options apart. */
  readonly display: number;
  readonly decimals: 0 | 1;
}

export interface Contribution {
  readonly criterionId: string;
  /** w · (r(winner) − r(second)); positive favors the winner. */
  readonly value: number;
}

export type Firmness =
  | {
      readonly level: 'tight' | 'clear';
      readonly change: WeightChange & {
        readonly direction: 'up' | 'down';
        /** Option that wins (or ties first) after the change. */
        readonly leader: string;
        readonly flips: boolean;
      };
    }
  | { readonly level: 'firm'; readonly change?: undefined };

export interface Result {
  readonly max: number;
  /** Ranking order: points descending, creation order on equal points. */
  readonly scores: readonly Score[];
  readonly winners: readonly string[];
  readonly tie: boolean;
  /** Winner against second; empty on a tie. Only non-zero, creation order. */
  readonly contributions: readonly Contribution[];
  readonly favor: string | null;
  readonly against: string | null;
  readonly firmness: Firmness | null;
  /** On a tie: first criterion whose one-step raise leaves one tied option ahead. */
  readonly tieBreak: (WeightChange & { readonly leader: string }) | null;
}

function points(decision: Decision) {
  return decision.options.map((option) =>
    decision.criteria.reduce((sum, criterion) => {
      const weight = criterion.weight ?? 0;
      const rating = decision.ratings[ratingKey(option.id, criterion.id)] ?? 1;
      return sum + weight * (rating - 1);
    }, 0),
  );
}

/** Round half up 100·p/m with exact integers. */
const rounded = (p: number, max: number, scale: 1 | 10) =>
  Math.floor((200 * scale * p + max) / (2 * max)) / scale;

/**
 * What-if leaders without recounting the table: changing one criterion's
 * weight by `delta` only moves its own term, `delta · (r − 1)` (SP-07 < 2 ms).
 */
function whatIf(decision: Decision) {
  const base = points(decision);
  const gains = decision.options.map((option) =>
    decision.criteria.map(
      (criterion) =>
        (decision.ratings[ratingKey(option.id, criterion.id)] ?? 1) - 1,
    ),
  );
  return (criterionIndex: number, delta: number) => {
    const values = base.map(
      (p, option) => p + delta * (gains[option]?.[criterionIndex] ?? 0),
    );
    const best = Math.max(...values);
    return decision.options
      .filter((_option, index) => values[index] === best)
      .map((option) => option.id);
  };
}

function firmness(decision: Decision, winner: string): Firmness {
  type Candidate = Firmness & { level: 'tight' | 'clear' };
  let best: { steps: number; candidate: Candidate['change'] } | null = null;
  const leaders = whatIf(decision);
  for (const [index, criterion] of decision.criteria.entries()) {
    const current = criterion.weight;
    if (current === null) continue;
    for (const weight of levels) {
      if (weight === current) continue;
      const top = leaders(index, weight - current);
      if (top.length === 1 && top[0] === winner) continue;
      const steps = Math.abs(weight - current);
      const flips = top.length === 1;
      const candidate = {
        criterionId: criterion.id,
        weight,
        direction: weight > current ? ('up' as const) : ('down' as const),
        leader: top.find((id) => id !== winner) ?? winner,
        flips,
      };
      const better =
        !best ||
        steps < best.steps ||
        (steps === best.steps &&
          (Number(flips) > Number(best.candidate.flips) ||
            (flips === best.candidate.flips &&
              candidate.direction === 'up' &&
              best.candidate.direction === 'down')));
      if (better) best = { steps, candidate };
    }
  }
  if (!best) return { level: 'firm' };
  return {
    level: best.steps === 1 ? 'tight' : 'clear',
    change: best.candidate,
  };
}

function tieBreak(decision: Decision, tied: readonly string[]) {
  const leaders = whatIf(decision);
  for (const [index, criterion] of decision.criteria.entries()) {
    const weight = criterion.weight;
    if (weight === null || weight === 5) continue;
    const change = { criterionId: criterion.id, weight: (weight + 1) as Level };
    const top = leaders(index, 1);
    const [leader] = top;
    if (top.length === 1 && leader !== undefined && tied.includes(leader))
      return { ...change, leader };
  }
  return null;
}

/** The complete result, or null while something is missing. */
export function evaluate(
  decision: Decision,
  change?: WeightChange,
): Result | null {
  if (!progress(decision).complete) return null;
  const effective: Decision = change
    ? {
        ...decision,
        criteria: decision.criteria.map((criterion) =>
          criterion.id === change.criterionId
            ? { ...criterion, weight: change.weight }
            : criterion,
        ),
      }
    : decision;
  const max =
    4 *
    effective.criteria.reduce(
      (sum, criterion) => sum + (criterion.weight ?? 0),
      0,
    );
  const values = points(effective);
  const integers = values.map((p) => rounded(p, max, 1));
  const needsDecimal = values.map((p, index) =>
    values.some(
      (other, j) =>
        j !== index && other !== p && integers[j] === integers[index],
    ),
  );
  const unsorted: Score[] = effective.options.map((option, index) => {
    const p = values[index] ?? 0;
    const decimal = needsDecimal[index] ?? false;
    return {
      optionId: option.id,
      points: p,
      rank: 1 + values.filter((other) => other > p).length,
      display: decimal ? rounded(p, max, 10) : (integers[index] ?? 0),
      decimals: decimal ? 1 : 0,
    };
  });
  // Array.prototype.sort is stable, so equal points keep creation order.
  const scores = [...unsorted].sort((a, b) => b.points - a.points);
  const winners = scores
    .filter((score) => score.rank === 1)
    .map((s) => s.optionId);
  const tie = winners.length > 1;
  const [first, second] = scores;
  let contributions: Contribution[] = [];
  let favor: string | null = null;
  let against: string | null = null;
  if (!tie && first && second) {
    contributions = effective.criteria
      .map((criterion) => ({
        criterionId: criterion.id,
        value:
          (criterion.weight ?? 0) *
          ((effective.ratings[ratingKey(first.optionId, criterion.id)] ?? 1) -
            (effective.ratings[ratingKey(second.optionId, criterion.id)] ?? 1)),
      }))
      .filter((item) => item.value !== 0);
    for (const item of contributions) {
      const favorValue = contributions.find(
        (c) => c.criterionId === favor,
      )?.value;
      const againstValue = contributions.find(
        (c) => c.criterionId === against,
      )?.value;
      if (
        item.value > 0 &&
        (favorValue === undefined || item.value > favorValue)
      )
        favor = item.criterionId;
      if (
        item.value < 0 &&
        (againstValue === undefined || item.value < againstValue)
      )
        against = item.criterionId;
    }
  }
  return {
    max,
    scores,
    winners,
    tie,
    contributions,
    favor,
    against,
    firmness: tie || !first ? null : firmness(effective, first.optionId),
    tieBreak: tie ? tieBreak(effective, winners) : null,
  };
}

/** Plain data used by examples, starters and the session. */
export interface DecisionData {
  readonly question: string;
  readonly options: readonly string[];
  readonly criteria: readonly {
    readonly name: string;
    readonly weight: Level | null;
  }[];
  /** ratings[criterionIndex][optionIndex], or empty for none. */
  readonly ratings: readonly (readonly Level[])[];
}

export function fromData(data: DecisionData): Decision {
  let decision = setQuestion(emptyDecision, data.question);
  for (const name of data.options) {
    const change = addOption(decision, name);
    if (!change.decision) throw new Error(`Invalid option: ${name}`);
    decision = change.decision;
  }
  for (const { name, weight } of data.criteria) {
    const change = addCriterion(decision, name, weight);
    if (!change.decision) throw new Error(`Invalid criterion: ${name}`);
    decision = change.decision;
  }
  data.ratings.forEach((row, criterionIndex) => {
    const criterion = decision.criteria[criterionIndex];
    row.forEach((rating, optionIndex) => {
      const option = decision.options[optionIndex];
      if (!criterion || !option) throw new Error('Invalid rating position');
      decision = setRating(decision, option.id, criterion.id, rating);
    });
  });
  return decision;
}

export const isEmpty = (decision: Decision) =>
  !decision.question.trim() &&
  decision.options.length === 0 &&
  decision.criteria.length === 0;

const idPattern = /^[oc][1-9][0-9]{0,5}$/;

/** Validate untrusted data (the session); null when anything is off. */
export function parseDecision(value: unknown): Decision | null {
  if (!value || typeof value !== 'object') return null;
  const { question, options, criteria, ratings, next } = value as Record<
    string,
    unknown
  >;
  if (
    typeof question !== 'string' ||
    length(question) > limits.question ||
    !Array.isArray(options) ||
    !Array.isArray(criteria) ||
    options.length > limits.options ||
    criteria.length > limits.criteria ||
    !ratings ||
    typeof ratings !== 'object' ||
    Array.isArray(ratings) ||
    typeof next !== 'number' ||
    !Number.isSafeInteger(next) ||
    next < 1
  )
    return null;
  const ids = new Set<string>();
  const readItems = <T extends Item>(
    list: unknown[],
    prefix: 'o' | 'c',
    extra: (raw: Record<string, unknown>) => Partial<T> | null,
  ): T[] | null => {
    const items: T[] = [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') return null;
      const { id, name } = raw as Record<string, unknown>;
      if (
        typeof id !== 'string' ||
        !idPattern.test(id) ||
        !id.startsWith(prefix) ||
        ids.has(id) ||
        Number(id.slice(1)) >= next ||
        typeof name !== 'string' ||
        name !== cleanName(name) ||
        nameError(name, items) !== null
      )
        return null;
      const rest = extra(raw as Record<string, unknown>);
      if (!rest) return null;
      ids.add(id);
      items.push({ ...rest, id, name } as T);
    }
    return items;
  };
  const parsedOptions = readItems<Item>(options, 'o', () => ({}));
  const parsedCriteria = readItems<Criterion>(criteria, 'c', ({ weight }) =>
    weight === null || isLevel(weight) ? { weight } : null,
  );
  if (!parsedOptions || !parsedCriteria) return null;
  const valid = new Set(
    parsedCriteria.flatMap((criterion) =>
      parsedOptions.map((option) => ratingKey(option.id, criterion.id)),
    ),
  );
  const parsedRatings: Record<string, Level> = {};
  for (const [key, rating] of Object.entries(ratings)) {
    if (!valid.has(key) || !isLevel(rating)) return null;
    parsedRatings[key] = rating;
  }
  return {
    question,
    options: parsedOptions,
    criteria: parsedCriteria,
    ratings: parsedRatings,
    next,
  };
}
