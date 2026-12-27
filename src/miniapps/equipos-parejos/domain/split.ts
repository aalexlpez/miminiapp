/**
 * The most even split there is, and a fair draw among all the ones that are
 * just as even (ficha v01, «Reparto»).
 *
 * People with the same level are interchangeable for the strength of a team,
 * so the search only counts how many people of each level go to each team.
 * With five levels that is a few thousand cases for 30 people, and every
 * case knows how many real splits it stands for: the draw is exact, and each
 * split has the same chance.
 */
import { levels, type Person } from './people';

/** A number in [0, 1); the browser gives it with `crypto`. */
export type Random = () => number;

/** People left to place, by level: `[how many 1s, how many 2s, …]`. */
type Counts = readonly number[];

interface Choice {
  readonly taken: Counts;
  readonly sum: number;
}

/** The strengths from `low` to `low + gap`, and the splits inside. */
interface StrengthRange {
  readonly low: number;
  readonly count: (team: number, left: Counts) => number;
  readonly ways: number;
}

export interface Split {
  /** Strongest team minus weakest team. */
  readonly gap: number;
  /** How many different splits are exactly this even. */
  readonly ways: number;
  /** One of them, drawn at random: the people of each team, in list order. */
  draw(random: Random): readonly (readonly Person[])[];
}

/** Sizes that differ by one person at most; the bigger teams go first. */
export function teamSizes(people: number, teams: number): number[] {
  const small = Math.floor(people / teams);
  const bigger = people % teams;
  return Array.from({ length: teams }, (_, i) => small + (i < bigger ? 1 : 0));
}

function choose(from: number, take: number): number {
  let result = 1;
  for (let i = 1; i <= take; i += 1) result = (result * (from - take + i)) / i;
  return Math.round(result);
}

/** Every way to take `size` people by level with a strength in the range. */
function choices(left: Counts, size: number, low: number, high: number) {
  const found: Choice[] = [];
  const taken = levels.map(() => 0);
  const visit = (index: number, missing: number, sum: number) => {
    if (sum + missing * levels[0] > high) return;
    if (index === 0) {
      if (missing > (left[0] ?? 0)) return;
      const total = sum + missing;
      if (total < low || total > high) return;
      taken[0] = missing;
      found.push({ taken: [...taken], sum: total });
      return;
    }
    const level = index + 1;
    if (sum + missing * level < low) return;
    for (let n = Math.min(missing, left[index] ?? 0); n >= 0; n -= 1) {
      taken[index] = n;
      visit(index - 1, missing - n, sum + n * level);
    }
    taken[index] = 0;
  };
  visit(levels.length - 1, size, 0);
  return found;
}

const waysToTake = (left: Counts, taken: Counts) =>
  taken.reduce((ways, n, i) => ways * choose(left[i] ?? 0, n), 1);

const minus = (left: Counts, taken: Counts) =>
  left.map((n, i) => n - (taken[i] ?? 0));

/** Counts the splits where every team is between `low` and `high`. */
function counter(sizes: readonly number[], low: number, high: number) {
  const known = new Map<string, number>();
  const count = (team: number, left: Counts): number => {
    const size = sizes[team];
    if (size === undefined) return 1;
    const key = `${team}:${left.join()}`;
    const before = known.get(key);
    if (before !== undefined) return before;
    let ways = 0;
    for (const { taken } of choices(left, size, low, high)) {
      const rest = count(team + 1, minus(left, taken));
      if (rest > 0) ways += waysToTake(left, taken) * rest;
    }
    known.set(key, ways);
    return ways;
  };
  return count;
}

const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));

function pickWeighted<T>(
  items: readonly T[],
  weight: (item: T) => number,
  random: Random,
): T {
  const weights = items.map(weight);
  let mark = random() * weights.reduce((sum, w) => sum + w, 0);
  for (const [i, item] of items.entries()) {
    const w = weights[i] ?? 0;
    if (w > 0 && mark < w) return item;
    mark -= w;
  }
  return items[weights.findLastIndex((w) => w > 0)] as T;
}

/** The first `take` of a random order. */
function pickSome<T>(items: T[], take: number, random: Random): T[] {
  for (let i = 0; i < take; i += 1) {
    const j = i + Math.floor(random() * (items.length - i));
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items.splice(0, take);
}

export function findSplit(people: readonly Person[], teams: number): Split {
  const sizes = teamSizes(people.length, teams);
  const all: Counts = levels.map(
    (level) => people.filter((person) => person.level === level).length,
  );
  const total = people.reduce((sum, person) => sum + person.level, 0);
  // Teams of the same size are interchangeable: swapping them is not new.
  const bigger = people.length % teams;
  const same = factorial(bigger) * factorial(teams - bigger);

  for (let gap = 0; ; gap += 1) {
    const ranges: StrengthRange[] = [];
    // The average always falls inside the range of the final strengths.
    for (
      let low = Math.ceil(total / teams - gap);
      low <= total / teams;
      low += 1
    ) {
      const count = counter(sizes, low, low + gap);
      const ways = count(0, all);
      if (ways > 0) ranges.push({ low, count, ways });
    }
    if (ranges.length === 0) continue;
    return {
      gap,
      ways: Math.round(ranges.reduce((sum, w) => sum + w.ways, 0) / same),
      draw(random) {
        const { low, count } = pickWeighted(ranges, (w) => w.ways, random);
        const waiting = levels.map((level) =>
          people.filter((person) => person.level === level),
        );
        const order = new Map(people.map((person, i) => [person.id, i]));
        let left = all;
        const drawn = sizes.map((size, team) => {
          const { taken } = pickWeighted(
            choices(left, size, low, low + gap),
            (choice) =>
              waysToTake(left, choice.taken) *
              count(team + 1, minus(left, choice.taken)),
            random,
          );
          left = minus(left, taken);
          return taken
            .flatMap((n, i) => pickSome(waiting[i] ?? [], n, random))
            .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
        });
        return drawn;
      },
    };
  }
}

/** The same groups of people give the same key, whatever the team order. */
export const splitKey = (teams: readonly (readonly Person[])[]) =>
  teams
    .map((team) =>
      team
        .map((person) => person.id)
        .sort()
        .join(),
    )
    .sort()
    .join('|');

export const strength = (team: readonly Person[]) =>
  team.reduce((sum, person) => sum + person.level, 0);

/** A split that was not shown yet, or `null` when all of them were. */
export function drawAnother(
  split: Split,
  seen: ReadonlySet<string>,
  random: Random,
): readonly (readonly Person[])[] | null {
  if (seen.size >= split.ways) return null;
  for (;;) {
    const teams = split.draw(random);
    if (!seen.has(splitKey(teams))) return teams;
  }
}
