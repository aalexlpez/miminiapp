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
import { levels, maxPeople, type Person } from './people';

/** A number in [0, 1); the browser gives it with `crypto`. */
export type Random = () => number;

/** How many people there are of each level: `[how many 1s, how many 2s, …]`. */
type Counts = readonly number[];

/** A team to fill, with the person marked «Uno por equipo» already in it. */
interface Slot {
  readonly size: number;
  /** Level of that person, or 0 when the team has nobody marked. */
  readonly mark: number;
}

/** People for a slot, who is left after them and the splits it counts for. */
interface Choice {
  readonly taken: Counts;
  readonly left: Counts;
  readonly ways: number;
}

/** One way of giving the marked people their teams. */
interface Plan {
  readonly slots: readonly Slot[];
  /** Real splits for each one counted with these slots. */
  readonly weight: number;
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

/** `ways[n][k]`: how many groups of `k` there are among `n` people. */
const ways: readonly (readonly number[])[] = Array.from(
  { length: maxPeople + 1 },
  (_, n) => {
    let last = 1;
    return Array.from({ length: n + 1 }, (_, k) => {
      if (k > 0) last = Math.round((last * (n - k + 1)) / k);
      return last;
    });
  },
);
const factorial = (n: number): number => (n < 2 ? 1 : n * factorial(n - 1));

/** Every group of `size` people with a strength from `low` to `high`. */
function groups(all: Counts, size: number, low: number, high: number) {
  const found: Counts[] = [];
  const taken = levels.map(() => 0);
  const visit = (index: number, missing: number, sum: number) => {
    const level = index + 1;
    // The people still missing add from 1 to `level` each.
    if (sum + missing > high || sum + missing * level < low) return;
    if (index === 0) {
      if (missing > (all[0] ?? 0)) return;
      taken[0] = missing;
      found.push([...taken]);
      return;
    }
    for (let n = Math.min(missing, all[index] ?? 0); n >= 0; n -= 1) {
      taken[index] = n;
      visit(index - 1, missing - n, sum + n * level);
    }
    taken[index] = 0;
  };
  visit(levels.length - 1, size, 0);
  return found;
}

/**
 * The marked people tell their teams apart, so each one gets a fixed team and
 * the count is never repeated for teams that only swap places. What is left
 * to decide is who goes to the bigger teams, when there are two sizes.
 */
function plans(sizes: readonly number[], marked: Counts): Plan[] {
  const [large = 0] = sizes;
  const small = sizes.at(-1) ?? 0;
  const larger = small === large ? sizes.length : sizes.indexOf(small);
  const found: Plan[] = [];
  const slotsFor = (size: number, taken: Counts) =>
    taken.flatMap((n, i) =>
      Array.from({ length: n }, () => ({ size, mark: i + 1 })),
    );
  const visit = (index: number, taken: Counts, weight: number) => {
    if (index < levels.length) {
      const have = marked[index] ?? 0;
      for (let n = 0; n <= have; n += 1)
        visit(index + 1, [...taken, n], weight * (ways[have]?.[n] ?? 0));
      return;
    }
    const inLarger = slotsFor(large, taken);
    const inSmaller = slotsFor(
      small,
      marked.map((n, i) => n - (taken[i] ?? 0)),
    );
    const freeLarger = larger - inLarger.length;
    const freeSmaller = sizes.length - larger - inSmaller.length;
    if (freeLarger < 0 || freeSmaller < 0) return;
    const free = (size: number, length: number) =>
      Array.from({ length }, () => ({ size, mark: 0 }));
    found.push({
      slots: [
        ...inLarger,
        ...inSmaller,
        ...free(large, freeLarger),
        ...free(small, freeSmaller),
      ],
      weight: weight / (factorial(freeLarger) * factorial(freeSmaller)),
    });
  };
  visit(0, [], 1);
  return found;
}

/** The ways to fill the slots with every team between `low` and `high`. */
function filler(all: Counts, low: number, high: number) {
  const groupsFor = new Map<string, readonly Counts[]>();
  const known = new Map<string, number>();
  const options = ({ size, mark }: Slot): readonly Counts[] => {
    const key = `${size}:${mark}`;
    const before = groupsFor.get(key);
    if (before) return before;
    const found = groups(all, size - (mark && 1), low - mark, high - mark);
    groupsFor.set(key, found);
    return found;
  };
  const choices = (slots: readonly Slot[], left: Counts): Choice[] => {
    const [slot, ...others] = slots;
    if (!slot) return [];
    const found: Choice[] = [];
    for (const taken of options(slot)) {
      const rest: number[] = [];
      let times = 1;
      for (let i = 0; i < taken.length && times > 0; i += 1) {
        const have = left[i] ?? 0;
        const n = taken[i] ?? 0;
        times *= ways[have]?.[n] ?? 0;
        rest.push(have - n);
      }
      if (times > 0) times *= count(others, rest);
      if (times > 0) found.push({ taken, left: rest, ways: times });
    }
    return found;
  };
  const count = (slots: readonly Slot[], left: Counts): number => {
    if (slots.length === 0) return 1;
    let sum = 0;
    for (let i = 0; i < left.length; i += 1) sum += (left[i] ?? 0) * (i + 1);
    for (const { mark } of slots) sum += mark;
    if (sum < low * slots.length || sum > high * slots.length) return 0;
    let key = left.join();
    for (const { size, mark } of slots) key += `:${size}.${mark}`;
    const before = known.get(key);
    if (before !== undefined) return before;
    let total = 0;
    for (const choice of choices(slots, left)) total += choice.ways;
    known.set(key, total);
    return total;
  };
  return { count, choices };
}

function pickWeighted<T extends { readonly ways: number }>(
  items: readonly T[],
  random: Random,
): T {
  let mark = random() * items.reduce((sum, item) => sum + item.ways, 0);
  for (const item of items) {
    if (mark < item.ways) return item;
    mark -= item.ways;
  }
  return items.at(-1) as T;
}

/** The first `take`, or all there are, of a random order. */
function pickSome<T>(items: T[], take: number, random: Random): T[] {
  for (let i = 0; i < Math.min(take, items.length); i += 1) {
    const j = i + Math.floor(random() * (items.length - i));
    [items[i], items[j]] = [items[j] as T, items[i] as T];
  }
  return items.splice(0, take);
}

const byLevel = (people: readonly Person[]) =>
  levels.map((level) => people.filter((person) => person.level === level));

/**
 * The most even split of these people, with the ones marked «Uno por equipo»
 * in different teams: there must be at least as many teams as marks.
 */
export function findSplit(people: readonly Person[], teams: number): Split {
  const sizes = teamSizes(people.length, teams);
  const free = byLevel(people.filter((person) => !person.apart));
  const marked = byLevel(people.filter((person) => person.apart));
  const all: Counts = free.map((group) => group.length);
  const possible = plans(
    sizes,
    marked.map((group) => group.length),
  );
  if (possible.length === 0) throw new RangeError('More marks than teams');
  const average = strength(people) / teams;

  for (let gap = 0; ; gap += 1) {
    // The average always falls inside the range of the final strengths.
    const found: {
      slots: readonly Slot[];
      choices: (slots: readonly Slot[], left: Counts) => Choice[];
      ways: number;
    }[] = [];
    for (let low = Math.ceil(average - gap); low <= average; low += 1) {
      const { count, choices } = filler(all, low, low + gap);
      for (const { slots, weight } of possible) {
        const splits = weight * count(slots, all);
        if (splits > 0) found.push({ slots, choices, ways: splits });
      }
    }
    if (found.length === 0) continue;
    return {
      gap,
      ways: Math.round(found.reduce((sum, option) => sum + option.ways, 0)),
      draw(random) {
        const { slots, choices } = pickWeighted(found, random);
        const waiting = free.map((group) => [...group]);
        const waitingMarked = marked.map((group) => [...group]);
        const order = new Map(people.map((person, i) => [person.id, i]));
        let left = all;
        const drawn = slots.map(({ mark }, i) => {
          const choice = pickWeighted(choices(slots.slice(i), left), random);
          left = choice.left;
          return [
            ...pickSome(waitingMarked[mark - 1] ?? [], 1, random),
            ...choice.taken.flatMap((n, level) =>
              pickSome(waiting[level] ?? [], n, random),
            ),
          ].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
        });
        // Bigger teams first, and otherwise no order that hints at the marks.
        return pickSome(drawn, drawn.length, random).sort(
          (a, b) => b.length - a.length,
        );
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
