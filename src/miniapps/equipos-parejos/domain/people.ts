/** The list of people: limits, cleaning and reading a pasted list. */

export const minPeople = 4;
export const maxPeople = 30;
export const maxNameLength = 24;
export const minTeams = 2;
export const maxTeams = 6;
export const levels = [1, 2, 3, 4, 5] as const;
export const defaultLevel = 3;

export type Level = (typeof levels)[number];

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly level: Level;
}

/** What people see as one character, so an emoji or an accent counts once. */
const graphemes = new Intl.Segmenter('es', { granularity: 'grapheme' });
export const nameLength = (name: string) => [...graphemes.segment(name)].length;

export const nameKey = (name: string) =>
  name.normalize('NFC').toLocaleLowerCase('es');

/** Emojis people use as bullets or to confirm, with all their parts. */
const emoji =
  '\\p{Extended_Pictographic}|\\p{Emoji_Modifier}|\\p{Regional_Indicator}|\\uFE0F|\\u200D|\\u20E3';

/** «1.», «2-», «3)», «•», «✅» and the spaces before a name in a chat list. */
const leading = new RegExp(
  `^(?:\\s|[-–—*•·▪◦‣>]|${emoji}|\\d{1,2}(?:\\uFE0F?\\u20E3|\\s*[.):\\-–]|\\s))+`,
  'u',
);
const trailing = new RegExp(`(?:\\s|[.,;]|${emoji})+$`, 'u');

function cleanName(raw: string): string {
  return raw
    .normalize('NFC')
    .replace(/\p{Cc}|\u200E|\u200F/gu, ' ')
    .replace(leading, '')
    .replace(trailing, '')
    .replace(/\s+/g, ' ');
}

/** One person per line, or separated by commas when there is a single line. */
export function readList(text: string): string[] {
  const lines = text.split(/\r\n|\r|\n/).filter((line) => line.trim());
  const parts = lines.length === 1 ? (lines[0] ?? '').split(/[,;]/) : lines;
  return parts.map(cleanName).filter((name) => /[\p{L}\p{N}]/u.test(name));
}

export interface Reading {
  /** Names that can be added, in the order they were written. */
  readonly names: readonly string[];
  /** Names already on the list or written twice. */
  readonly repeated: readonly string[];
  /** Names over the limit of characters. */
  readonly long: readonly string[];
  /** Names that no longer fit on the list. */
  readonly extra: number;
}

export function readNames(text: string, people: readonly Person[]): Reading {
  const taken = new Set(people.map((person) => nameKey(person.name)));
  const names: string[] = [];
  const repeated: string[] = [];
  const long: string[] = [];
  let extra = 0;
  for (const name of readList(text)) {
    if (nameLength(name) > maxNameLength) long.push(name);
    else if (taken.has(nameKey(name))) repeated.push(name);
    else if (people.length + names.length >= maxPeople) extra += 1;
    else {
      taken.add(nameKey(name));
      names.push(name);
    }
  }
  return { names, repeated, long, extra };
}

/** At least two people on each team. */
export const teamsAllowed = (count: number) =>
  Math.min(maxTeams, Math.max(minTeams, Math.floor(count / 2)));
