/**
 * What the organizer writes, and the closed schema that reads it back from
 * the browser (ADR-MMA-033, D-E3). Anything that does not match is discarded,
 * never repaired; a list untouched for more than 90 days is not shown again.
 */
import {
  levels,
  maxNameLength,
  maxPeople,
  maxTeams,
  minTeams,
  nameKey,
  nameLength,
  tidy,
  type Person,
} from './people';

export interface Roster {
  readonly people: readonly Person[];
  /** How many teams were asked for; fewer are made if they do not fit. */
  readonly teams: number;
  /** Names given to the teams, in order; an empty one keeps «Equipo 1». */
  readonly names: readonly string[];
}

export const emptyRoster: Roster = { people: [], teams: minTeams, names: [] };

export const storageKey = 'miminiapp.equipos-parejos.v1';
export const storageVersion = 1;
export const maxAgeMilliseconds = 90 * 24 * 60 * 60 * 1000;
/** A last change ahead of the clock by more than this would never expire. */
const maxAheadMilliseconds = 24 * 60 * 60 * 1000;
const maxIdLength = 64;

export interface Stored {
  readonly version: typeof storageVersion;
  /** Milliseconds since the epoch of the last change the person made. */
  readonly changedAt: number;
  readonly roster: Roster;
}

export type ReadResult =
  | { readonly kind: 'ok'; readonly roster: Roster }
  | { readonly kind: 'expired' }
  | { readonly kind: 'invalid' };

export const toStored = (roster: Roster, changedAt: number): Stored => ({
  version: storageVersion,
  changedAt,
  roster,
});

type Shape = Record<string, unknown>;

function isShape(value: unknown, keys: readonly string[]): value is Shape {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false;
  const own = Object.keys(value);
  return own.length === keys.length && own.every((key) => keys.includes(key));
}

/** A name exactly as this miniapp writes it. */
const isName = (value: unknown): value is string =>
  typeof value === 'string' &&
  value !== '' &&
  nameLength(value) <= maxNameLength &&
  tidy(value) === value;

function readPeople(value: unknown): Person[] | undefined {
  if (!Array.isArray(value) || value.length > maxPeople) return undefined;
  const ids = new Set<string>();
  const names = new Set<string>();
  const people: Person[] = [];
  for (const item of value) {
    if (!isShape(item, ['id', 'name', 'level', 'apart'])) return undefined;
    const { id, name, apart } = item;
    const level = levels.find((one) => one === item.level);
    if (typeof id !== 'string' || id === '' || id.length > maxIdLength)
      return undefined;
    if (!isName(name) || !level || typeof apart !== 'boolean') return undefined;
    if (ids.has(id) || names.has(nameKey(name))) return undefined;
    ids.add(id);
    names.add(nameKey(name));
    people.push({ id, name, level, apart });
  }
  return people;
}

function readRoster(value: unknown): Roster | undefined {
  if (!isShape(value, ['people', 'teams', 'names'])) return undefined;
  const people = readPeople(value.people);
  const { teams, names } = value;
  if (!people) return undefined;
  if (
    typeof teams !== 'number' ||
    !Number.isInteger(teams) ||
    teams < minTeams ||
    teams > maxTeams
  )
    return undefined;
  if (!Array.isArray(names) || names.length > maxTeams) return undefined;
  if (!names.every((name) => name === '' || isName(name))) return undefined;
  return { people, teams, names };
}

/** Reads what the browser kept, already parsed from JSON. */
export function readStored(value: unknown, now: number): ReadResult {
  if (!isShape(value, ['version', 'changedAt', 'roster']))
    return { kind: 'invalid' };
  const { version, changedAt } = value;
  if (version !== storageVersion) return { kind: 'invalid' };
  if (typeof changedAt !== 'number' || !Number.isSafeInteger(changedAt))
    return { kind: 'invalid' };
  if (changedAt <= 0 || changedAt - now > maxAheadMilliseconds)
    return { kind: 'invalid' };
  if (now - changedAt > maxAgeMilliseconds) return { kind: 'expired' };
  const roster = readRoster(value.roster);
  return roster ? { kind: 'ok', roster } : { kind: 'invalid' };
}
