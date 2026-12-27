/**
 * EP-A01 and EP-A02: the split is checked against an independent search that
 * tries every way to make the teams, person by person.
 */
import { describe, expect, it } from 'vitest';
import { examplePeople } from '../domain/example';
import type { Level, Person } from '../domain/people';
import {
  drawAnother,
  findSplit,
  splitKey,
  strength,
  teamSizes,
} from '../domain/split';

/** A repeatable sequence of numbers in [0, 1) (mulberry32). */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function group(random: () => number, count: number): Person[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i}`,
    name: `Persona ${i}`,
    level: (1 + Math.floor(random() * 5)) as Level,
    apart: false,
  }));
}

/** Every split with the right sizes, by gap: how many and which. */
function everySplit(people: readonly Person[], teams: number) {
  const sizes = teamSizes(people.length, teams);
  const found = new Map<string, number>();
  const built: Person[][] = sizes.map(() => []);
  const place = (index: number) => {
    const person = people[index];
    if (!person) {
      if (built.some((team) => team.filter((one) => one.apart).length > 1))
        return;
      const sums = built.map(strength);
      found.set(splitKey(built), Math.max(...sums) - Math.min(...sums));
      return;
    }
    built.forEach((team, i) => {
      if (team.length >= (sizes[i] ?? 0)) return;
      team.push(person);
      place(index + 1);
      team.pop();
    });
  };
  place(0);
  const least = Math.min(...found.values());
  const best = [...found].filter(([, gap]) => gap === least);
  return { least, best: new Set(best.map(([key]) => key)), all: found.size };
}

// The exhaustive searches take a few seconds on a busy machine.
describe('the most even split', { timeout: 30_000 }, () => {
  it('gives 16 and 16 in the example, one of 22 among 126', () => {
    const split = findSplit(examplePeople, 2);
    const every = everySplit(examplePeople, 2);
    expect(every.all).toBe(126);
    expect(split.gap).toBe(0);
    expect(split.ways).toBe(22);
    expect(every.best.size).toBe(22);
    expect(split.draw(seeded(1)).map(strength)).toEqual([16, 16]);
  });

  it('matches the exhaustive search in groups of 4 to 10 people', () => {
    const random = seeded(33);
    for (let round = 0; round < 60; round += 1) {
      const people = group(random, 4 + (round % 7));
      for (let teams = 2; teams <= people.length / 2; teams += 1) {
        const split = findSplit(people, teams);
        const every = everySplit(people, teams);
        expect(split.gap).toBe(every.least);
        expect(split.ways).toBe(every.best.size);
        for (let i = 0; i < 5; i += 1) {
          const drawn = split.draw(random);
          expect(drawn.map((team) => team.length)).toEqual(
            teamSizes(people.length, teams),
          );
          expect(every.best.has(splitKey(drawn))).toBe(true);
        }
      }
    }
  });

  it('keeps the marked people in different teams, and nothing else changes', () => {
    const goalkeepers = examplePeople.map((person) => ({
      ...person,
      apart: ['Beto', 'Hugo'].includes(person.name),
    }));
    const example = findSplit(goalkeepers, 2);
    expect(example.gap).toBe(0);
    expect(example.ways).toBe(11);

    const random = seeded(4);
    for (let round = 0; round < 60; round += 1) {
      const count = 4 + (round % 7);
      const teams = 2 + (round % (Math.floor(count / 2) - 1));
      const marks = 1 + (round % teams);
      const people = group(random, count).map((person, i) => ({
        ...person,
        apart: i % 2 === 0 && i / 2 < marks,
      }));
      const split = findSplit(people, teams);
      const every = everySplit(people, teams);
      expect(split.gap).toBe(every.least);
      expect(split.ways).toBe(every.best.size);
      for (let i = 0; i < 5; i += 1)
        expect(every.best.has(splitKey(split.draw(random)))).toBe(true);
    }
    expect(() =>
      findSplit(
        examplePeople.map((person) => ({ ...person, apart: true })),
        2,
      ),
    ).toThrow(RangeError);
  });

  it('gives every even split the same chance', () => {
    const random = seeded(7);
    const split = findSplit(examplePeople, 2);
    const times = new Map<string, number>();
    const rounds = 22_000;
    for (let i = 0; i < rounds; i += 1) {
      const key = splitKey(split.draw(random));
      times.set(key, (times.get(key) ?? 0) + 1);
    }
    expect(times.size).toBe(22);
    // 1000 each on average; five standard deviations are about 155.
    for (const count of times.values()) {
      expect(count).toBeGreaterThan(845);
      expect(count).toBeLessThan(1155);
    }
  });

  it('gives the same chance with marks and teams of two sizes', () => {
    const random = seeded(21);
    const people = group(random, 7).map((person, i) => ({
      ...person,
      apart: i < 2,
    }));
    const split = findSplit(people, 3);
    const { best } = everySplit(people, 3);
    expect(split.ways).toBe(best.size);
    const rounds = 1000 * best.size;
    const times = new Map<string, number>();
    let markedFirst = 0;
    for (let i = 0; i < rounds; i += 1) {
      const teams = split.draw(random);
      times.set(splitKey(teams), (times.get(splitKey(teams)) ?? 0) + 1);
      if (teams[1]?.some((person) => person.apart)) markedFirst += 1;
    }
    expect(times.size).toBe(best.size);
    for (const count of times.values()) {
      expect(count).toBeGreaterThan(845);
      expect(count).toBeLessThan(1155);
    }
    // The order of the teams does not tell who has a mark.
    expect(markedFirst).toBeLessThan(rounds);
  });

  it('never repeats a mix while there are others, and then says so', () => {
    const random = seeded(11);
    const split = findSplit(examplePeople, 2);
    const seen = new Set<string>();
    for (let i = 0; i < 22; i += 1) {
      const teams = drawAnother(split, seen, random);
      expect(teams).not.toBeNull();
      seen.add(splitKey(teams ?? []));
    }
    expect(seen.size).toBe(22);
    expect(drawAnother(split, seen, random)).toBeNull();
  });

  it('places everyone once, in list order, with uneven sizes too', () => {
    const people = group(seeded(5), 11);
    const teams = findSplit(people, 3).draw(seeded(6));
    expect(teams.map((team) => team.length)).toEqual([4, 4, 3]);
    expect(
      teams
        .flat()
        .map((person) => person.id)
        .sort(),
    ).toEqual(people.map((person) => person.id).sort());
    for (const team of teams) {
      const order = team.map((person) => Number(person.id.slice(1)));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });
});
