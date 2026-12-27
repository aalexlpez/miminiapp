import type { Person } from './domain/people';

/** A team as others see it: there is no room here for levels or marks. */
export interface SharedTeam {
  readonly name: string;
  readonly people: readonly string[];
}

/**
 * The only way out of the page, for the text and for the image: team names
 * and people, in list order. Never levels, points, marks or how even it came
 * out (ficha v01, D-E2).
 */
export const toShare = (
  teams: readonly (readonly Person[])[],
  names: readonly string[],
): SharedTeam[] =>
  teams.map((team, i) => ({
    name: names[i] ?? '',
    people: team.map((person) => person.name),
  }));

export const chatText = (teams: readonly SharedTeam[]) =>
  teams
    .map(({ name, people }) =>
      [name, ...people.map((person) => `- ${person}`)].join('\n'),
    )
    .join('\n\n');
