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

/**
 * How many people there are of each level, and after them how many of each
 * level have the mark «Uno por equipo»: ten numbers, none over 30.
 */
type Counts = readonly number[];

/** The strengths from `low` to `low + gap`, and the splits inside. */
interface StrengthRange {
  readonly ways: number;
  readonly count: (team: number, left: Counts) => number;
  /** Everyone the next team can take, by level. */
  readonly choices: (team: number, left: Counts) => readonly Counts[];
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

const levelOf = (index: number) => (index % levels.length) + 1;
const headcount = (counts: Counts) => counts.reduce((sum, n) => sum + n, 0);
const points = (counts: Counts) =>
  counts.reduce((sum, n, i) => sum + n * levelOf(i), 0);
const marks = (counts: Counts) => headcount(counts.slice(levels.length));

/** Every possible team of `size` people with a strength from `low` to `high`. */
function possibleTeams(all: Counts, size: number, low: number, high: number) {
  const found: Counts[] = [];
  const taken = all.map(() => 0);
  const visit = (index: number, missing: number, sum: number) => {
    if (index < 0) {
      if (missing === 0 && sum >= low && sum <= high) found.push([...taken]);
      return;
    }
    // One marked person at most on each team.
    const marked = index >= levels.length;
    const most = marked ? 1 - marks(taken) : missing;
    for (let n = Math.min(most, missing, all[index] ?? 0); n >= 0; n -= 1) {
      taken[index] = n;
      visit(index - 1, missing - n, sum + n * levelOf(index));
    }
    taken[index] = 0;
  };
  visit(all.length - 1, size, 0);
  return found;
}

const fits = (left: Counts, taken: Counts) =>
  taken.every((n, i) => n <= (left[i] ?? 0));

const waysToTake = (left: Counts, taken: Counts) =>
  taken.reduce(
    (ways, n, i) => (n === 0 ? ways : ways * choose(left[i] ?? 0, n)),
    1,
  );

const minus = (left: Counts, taken: Counts) =>
  left.map((n, i) => n - (taken[i] ?? 0));

/** The splits where the strength of every team is between `low` and `high`. */
function strengthRange(
  all: Counts,
  sizes: readonly number[],
  low: number,
  high: number,
): StrengthRange {
  const teams = new Map(
    sizes.map((size) => [size, possibleTeams(all, size, low, high)]),
  );
  const choices = (team: number, left: Counts) =>
    (teams.get(sizes[team] ?? 0) ?? []).filter((taken) => fits(left, taken));
  const known = new Map<number, number>();
  const count = (team: number, left: Counts): number => {
    const missing = sizes.length - team;
    if (missing === 0) return 1;
    const sum = points(left);
    if (sum < low * missing || sum > high * missing || marks(left) > missing)
      return 0;
    // Ten numbers under 32 fit in one exact number.
    const key = left.reduce((code, n) => code * 32 + n, 0);
    const before = known.get(key);
    if (before !== undefined) return before;
    let ways = 0;
    for (const taken of choices(team, left)) {
      const rest = count(team + 1, minus(left, taken));
      if (rest > 0) ways += waysToTake(left, taken) * rest;
    }
    known.set(key, ways);
    return ways;
  };
  return { ways: count(0, all), count, choices };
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

/**
 * The most even split of these people, with the ones marked «Uno por equipo»
 * in different teams: there must be at least as many teams as marks.
 */
export function findSplit(people: readonly Person[], teams: number): Split {
  const sizes = teamSizes(people.length, teams);
  const groups = [false, true].flatMap((marked) =>
    levels.map((level) =>
      people.filter(
        (person) => person.level === level && person.apart === marked,
      ),
    ),
  );
  const all: Counts = groups.map((group) => group.length);
  if (marks(all) > teams) throw new RangeError('More marks than teams');
  const average = strength(people) / teams;
  // Teams of the same size are interchangeable: swapping them is not new.
  const bigger = people.length % teams;
  const same = factorial(bigger) * factorial(teams - bigger);

  for (let gap = 0; ; gap += 1) {
    const ranges: StrengthRange[] = [];
    // The average always falls inside the range of the final strengths.
    for (let low = Math.ceil(average - gap); low <= average; low += 1) {
      const range = strengthRange(all, sizes, low, low + gap);
      if (range.ways > 0) ranges.push(range);
    }
    if (ranges.length === 0) continue;
    return {
      gap,
      ways: Math.round(ranges.reduce((sum, { ways }) => sum + ways, 0) / same),
      draw(random) {
        const { count, choices } = pickWeighted(ranges, (r) => r.ways, random);
        const waiting = groups.map((group) => [...group]);
        const order = new Map(people.map((person, i) => [person.id, i]));
        let left = all;
        return sizes.map((_, team) => {
          const from = left;
          const taken = pickWeighted(
            choices(team, from),
            (option) =>
              waysToTake(from, option) * count(team + 1, minus(from, option)),
            random,
          );
          left = minus(from, taken);
          return taken
            .flatMap((n, i) => pickSome(waiting[i] ?? [], n, random))
            .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
        });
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
