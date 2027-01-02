import type { Level, Person } from './people';

/** Fictitious people; their total is 32, so two teams can be 16 and 16. */
const list: readonly (readonly [string, Level])[] = [
  ['Ana', 5],
  ['Beto', 4],
  ['Carla', 3],
  ['Dani', 3],
  ['Eli', 2],
  ['Fer', 5],
  ['Gabo', 4],
  ['Hugo', 2],
  ['Iris', 3],
  ['Juan', 1],
];

export const examplePeople: readonly Person[] = list.map(
  ([name, level], index) => ({
    id: `example-${index}`,
    name,
    level,
    apart: false,
  }),
);
