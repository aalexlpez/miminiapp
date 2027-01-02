/** The list of people: limits, cleaning and reading a pasted list. */

export const minPeople = 4;
export const maxPeople = 30;
export const maxNameLength = 24;
export const minTeams = 2;
export const maxTeams = 6;
export const levels = [1, 2, 3, 4, 5] as const;
export const defaultLevel: Level = 3;

export type Level = (typeof levels)[number];

export interface Person {
  readonly id: string;
  readonly name: string;
  readonly level: Level;
  /** «Uno por equipo»: people with this mark never share a team. */
  readonly apart: boolean;
}

/** What people see as one character, so an emoji or an accent counts once. */
const graphemes = new Intl.Segmenter('es', { granularity: 'grapheme' });
export const nameLength = (name: string) => [...graphemes.segment(name)].length;
export const clip = (name: string) =>
  [...graphemes.segment(name)]
    .slice(0, maxNameLength)
    .map(({ segment }) => segment)
    .join('')
    .trim();

export const nameKey = (name: string) =>
  name.normalize('NFC').toLocaleLowerCase('es');

/** Emojis people use as bullets or to confirm, with all their parts. */
const emoji =
  '\\p{Extended_Pictographic}|\\p{Emoji_Modifier}|\\p{Regional_Indicator}|\\uFE0F|\\u200D|\\u20E3';

/** «1.», «2-», «3)», «•», «✅», «[x]» and the spaces before a name in a chat list. */
const leading = new RegExp(
  `^(?:\\s|[-–—*•·▪◦‣>]|\\[[\\sxX]?\\]|${emoji}|\\d{1,2}(?:\\uFE0F?\\u20E3|\\s*[.):\\-–]|\\s))+`,
  'u',
);
const trailing = new RegExp(`(?:\\s|[.,;]|${emoji})+$`, 'u');

/** Characters nobody can see, or that turn the line around (as in CC-02). */
const invisible =
  /[\p{Cc}\u00ad\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f]/gu;

/** A name as it is kept: accents in one way, and single spaces. */
export const tidy = (text: string) =>
  text
    .normalize('NFC')
    .replace(/\s/g, ' ')
    .replace(invisible, '')
    .trim()
    .replace(/ +/g, ' ');

const cleanName = (raw: string) =>
  tidy(tidy(raw).replace(leading, '').replace(trailing, ''));

/** A line that starts with its number: «1. Ana», «2) Beto», «3️⃣ Carla». */
const numbered = new RegExp(
  `^(?:\\s|${emoji})*0?(\\d{1,2})(?:\\uFE0F?\\u20E3|\\s*[.):\\-–]|\\s)`,
  'u',
);

/**
 * What a chat list carries besides people: «Titulares:» and, when the list is
 * numbered, whatever comes before number 1, such as «Partido del jueves».
 */
function onlyPeople(lines: readonly string[]): readonly string[] {
  const numbers = lines.map((line) => numbered.exec(line)?.[1]);
  const first = numbers.indexOf('1');
  const list = first > 0 && numbers[first + 1] === '2' ? first : 0;
  return lines.slice(list).filter((line) => !/:\s*$/.test(line));
}

/** «Ana, Beto y Carla»: the last two come joined when it is a sentence. */
function sentence(line: string): readonly string[] {
  const parts = line.split(/[,;]/);
  const last = parts.pop() ?? '';
  return parts.length === 0
    ? [last]
    : [...parts, ...last.split(/\s(?:y|e|and)\s/iu)];
}

/** One person per line, or separated by commas when there is a single line. */
export function readList(text: string): string[] {
  const lines = text.split(/\r\n|\r|\n/).filter((line) => line.trim());
  const parts =
    lines.length === 1 ? sentence(lines[0] ?? '') : onlyPeople(lines);
  return parts.map(cleanName).filter((name) => /[\p{L}\p{N}]/u.test(name));
}

export interface Reading {
  /** Names that can be added, in the order they were written. */
  readonly names: readonly string[];
  /** Names already on the list or written twice. */
  readonly repeated: readonly string[];
  /** Names over the limit of characters, cut there to be recognised. */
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
    if (nameLength(name) > maxNameLength) long.push(`${clip(name)}…`);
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
