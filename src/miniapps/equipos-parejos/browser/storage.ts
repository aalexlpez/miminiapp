/**
 * The only place that touches `localStorage` (ADR-MMA-033, D-E3): one key of
 * its own, written only when the person writes something. Every failure is
 * reported so the app can go on in memory.
 */
import {
  readStored,
  storageKey,
  toStored,
  type ReadResult,
  type Roster,
} from '../domain/roster';

export type Recovered =
  ReadResult | { readonly kind: 'none' } | { readonly kind: 'unavailable' };

/** Removes the key; false if the browser does not allow it. */
export function forgetRoster(): boolean {
  try {
    window.localStorage.removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

/** Reads the saved list; an expired or invalid one is removed. */
export function recoverRoster(now = Date.now()): Recovered {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(storageKey);
  } catch {
    return { kind: 'unavailable' };
  }
  if (raw === null) return { kind: 'none' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = undefined;
  }
  const read = readStored(parsed, now);
  if (read.kind === 'ok' || forgetRoster()) return read;
  return { kind: 'unavailable' };
}

/** Saves the list, or removes the key when nobody is left. */
export function saveRoster(roster: Roster, now = Date.now()): boolean {
  if (roster.people.length === 0) return forgetRoster();
  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(toStored(roster, now)),
    );
    return true;
  } catch {
    return false;
  }
}
