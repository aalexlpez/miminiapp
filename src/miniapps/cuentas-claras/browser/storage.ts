/**
 * The only place that touches `localStorage` (ADR-MMA-029, D-C1): one key of
 * its own, written only when the person writes something. Every failure is
 * reported so the app can go on in memory.
 */
import type { Workspace } from '../domain/accounts';
import { isBlank, readStored, storageKey, toStored } from '../domain/stored';

export type Recovered =
  | { readonly kind: 'none' }
  | {
      readonly kind: 'ok';
      readonly accounts: Workspace;
      readonly changedAt: number;
    }
  | { readonly kind: 'expired' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'unavailable' };

function storage(): Storage {
  return window.localStorage;
}

/** Removes the key; false if the browser does not allow it. */
export function forgetAccounts(): boolean {
  try {
    storage().removeItem(storageKey);
    return true;
  } catch {
    return false;
  }
}

/** Reads the saved accounts; expired or invalid ones are removed. */
export function recoverAccounts(now = Date.now()): Recovered {
  let raw: string | null;
  try {
    raw = storage().getItem(storageKey);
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
  if (read.kind === 'ok') {
    if (isBlank(read.accounts)) {
      forgetAccounts();
      return { kind: 'none' };
    }
    return read;
  }
  if (!forgetAccounts()) return { kind: 'unavailable' };
  return read;
}

/** Saves the accounts, or removes the key when nothing is left. */
export function saveAccounts(accounts: Workspace, now = Date.now()): boolean {
  if (isBlank(accounts)) return forgetAccounts();
  try {
    storage().setItem(storageKey, JSON.stringify(toStored(accounts, now)));
    return true;
  } catch {
    return false;
  }
}
