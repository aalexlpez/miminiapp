import type { Person } from './domain/people';

/**
 * What goes to the chat: the teams and their people, in list order. Never
 * levels, points or how even it came out (ficha v01, D-E2).
 */
export const chatText = (
  teams: readonly (readonly Person[])[],
  names: readonly string[],
) =>
  teams
    .map((team, i) =>
      [names[i], ...team.map((person) => `- ${person.name}`)].join('\n'),
    )
    .join('\n\n');
