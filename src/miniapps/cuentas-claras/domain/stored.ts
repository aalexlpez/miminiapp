/**
 * Saved accounts (ADR-MMA-029, D-C1): what goes to the browser and the closed
 * schema that reads it back. Anything that does not match is discarded, never
 * repaired; accounts untouched for more than 30 days are not shown again.
 * Version 1 also kept the currency chosen among seven (ficha v02); since the
 * single `$` currency (v04) it is read once more and its amounts turned into
 * cents. Since the ficha v06, names and concepts saved with invisible
 * characters are read without them, as a name is written now.
 */
import {
  cleanName,
  emptyWorkspace,
  hasAmounts,
  maxExpenses,
  maxPeople,
  nameKey,
  type Payment,
  type Person,
  type SavedExpense,
  type TipSetting,
  type Workspace,
} from './accounts';
import { centsPerUnit, legacySum, legacyUnits, maxUnits } from './money';
import { tipRates } from './tip';

export const storageKey = 'miminiapp.cuentas-claras.v1';
export const storageVersion = 2;
export const maxAgeMilliseconds = 30 * 24 * 60 * 60 * 1000;
/**
 * A last change ahead of the clock by more than this was not written by this
 * browser's clock as it is: those accounts would never expire (CC-02).
 */
const maxAheadMilliseconds = 24 * 60 * 60 * 1000;
/** Largest expense, and largest payment: every expense together. */
const maxExpense = maxUnits * centsPerUnit;
const maxPayment = maxExpenses * maxExpense;

const maxNameLength = 40;
const maxConceptLength = 40;
const maxAmountText = 400;
const maxIdLength = 64;
/** Payments marked in one way of paying; far beyond any real group. */
const maxPayments = 500;

export interface Stored {
  readonly version: typeof storageVersion;
  /** Milliseconds since the epoch of the last change the person made. */
  readonly changedAt: number;
  readonly accounts: Workspace;
}

export type ReadResult =
  | {
      readonly kind: 'ok';
      readonly accounts: Workspace;
      readonly changedAt: number;
    }
  | { readonly kind: 'expired' }
  | { readonly kind: 'invalid' };

/** Nothing written yet: no people and no amounts. */
export function isBlank(space: Workspace): boolean {
  return space.people.length === 0 && !hasAmounts(space);
}

export function toStored(accounts: Workspace, changedAt: number): Stored {
  return { version: storageVersion, changedAt, accounts };
}

type Shape = Record<string, unknown>;

function isShape(value: unknown, keys: readonly string[]): value is Shape {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return false;
  const own = Object.keys(value);
  return own.length === keys.length && own.every((key) => keys.includes(key));
}

const isText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && value.length <= max;

const isId = (value: unknown): value is string =>
  isText(value, maxIdLength) && value !== '';

const isMinor = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value > 0;

/**
 * Spaces as a name was always saved; what else `cleanName` takes away since
 * the ficha v06 is taken away here too.
 */
function readName(value: unknown, max: number): string | undefined {
  if (!isText(value, max) || value.trim().replace(/\s+/g, ' ') !== value)
    return undefined;
  return cleanName(value);
}

function readPeople(value: unknown): Person[] | undefined {
  if (!Array.isArray(value) || value.length > maxPeople) return undefined;
  const ids = new Set<string>();
  const names = new Set<string>();
  const people: Person[] = [];
  for (const item of value) {
    if (!isShape(item, ['id', 'name'])) return undefined;
    const { id } = item;
    const name = readName(item.name, maxNameLength);
    if (!isId(id) || name === undefined || name === '') return undefined;
    const key = nameKey(name);
    if (ids.has(id) || names.has(key)) return undefined;
    ids.add(id);
    names.add(key);
    people.push({ id, name });
  }
  return people;
}

function readBill(
  value: unknown,
  known: ReadonlySet<string>,
): Record<string, string> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    return undefined;
  const bill: Record<string, string> = {};
  for (const [id, text] of Object.entries(value)) {
    if (!known.has(id) || !isText(text, maxAmountText)) return undefined;
    // Sums are gone since the ficha v05: a saved one becomes its total.
    bill[id] = legacySum(text);
  }
  return bill;
}

function readTip(
  value: unknown,
  known: ReadonlySet<string>,
): TipSetting | null | undefined {
  if (value === null) return null;
  if (isShape(value, ['kind', 'rate', 'payer'])) {
    const { kind, rate, payer } = value;
    const found = tipRates.find((item) => item === rate);
    if (kind !== 'percent' || found === undefined) return undefined;
    if (!isId(payer) || !known.has(payer)) return undefined;
    return { kind: 'percent', rate: found, payer };
  }
  if (isShape(value, ['kind', 'amount', 'payer'])) {
    const { kind, amount, payer } = value;
    if (kind !== 'fixed' || !isText(amount, maxAmountText)) return undefined;
    if (!isId(payer) || !known.has(payer)) return undefined;
    return { kind: 'fixed', amount: legacySum(amount), payer };
  }
  return undefined;
}

function readExpenses(
  value: unknown,
  known: ReadonlySet<string>,
): SavedExpense[] | undefined {
  if (!Array.isArray(value) || value.length > maxExpenses) return undefined;
  const ids = new Set<string>();
  const expenses: SavedExpense[] = [];
  for (const item of value) {
    if (!isShape(item, ['id', 'payer', 'amount', 'participants', 'concept']))
      return undefined;
    const { id, payer, amount, participants } = item;
    if (!isId(id) || ids.has(id)) return undefined;
    if (!isId(payer) || !known.has(payer) || !isMinor(amount)) return undefined;
    const concept = readName(item.concept, maxConceptLength);
    if (concept === undefined) return undefined;
    if (!Array.isArray(participants)) return undefined;
    const members = new Set<string>();
    for (const member of participants) {
      if (!isId(member) || !known.has(member) || members.has(member))
        return undefined;
      members.add(member);
    }
    ids.add(id);
    expenses.push({ id, payer, amount, participants: [...members], concept });
  }
  return expenses;
}

function readPayments(
  value: unknown,
  known: ReadonlySet<string>,
): Payment[] | undefined {
  if (!Array.isArray(value) || value.length > maxPayments) return undefined;
  const payments: Payment[] = [];
  for (const item of value) {
    if (!isShape(item, ['from', 'to', 'amount'])) return undefined;
    const { from, to, amount } = item;
    if (!isId(from) || !isId(to) || from === to) return undefined;
    if (!known.has(from) || !known.has(to) || !isMinor(amount))
      return undefined;
    payments.push({ from, to, amount });
  }
  return payments;
}

/** The accounts as saved, or undefined if anything does not fit. */
export function readAccounts(value: unknown): Workspace | undefined {
  return isShape(value, Object.keys(emptyWorkspace))
    ? readFields(value, 1)
    : undefined;
}

/**
 * Accounts of version 1, with their currency: amounts of a currency without
 * cents are multiplied into cents; with no currency there can be no amounts.
 */
export function readLegacyAccounts(value: unknown): Workspace | undefined {
  if (!isShape(value, [...Object.keys(emptyWorkspace), 'currency']))
    return undefined;
  const { currency } = value;
  if (currency === null) {
    const accounts = readFields(value, 1);
    return accounts && !hasAmounts(accounts) ? accounts : undefined;
  }
  if (typeof currency !== 'string' || !Object.hasOwn(legacyUnits, currency))
    return undefined;
  return readFields(value, centsPerUnit / (legacyUnits[currency] ?? 1));
}

function readFields(value: Shape, factor: number): Workspace | undefined {
  const people = readPeople(value.people);
  if (!people) return undefined;
  const known = new Set(people.map((person) => person.id));
  const mode = value.mode;
  if (mode !== 'bill' && mode !== 'expenses') return undefined;
  const bill = readBill(value.bill, known);
  const tip = readTip(value.tip, known);
  const expenses = readExpenses(value.expenses, known);
  if (!bill || tip === undefined || !expenses) return undefined;
  if (!isShape(value.paid, ['bill', 'expenses'])) return undefined;
  const billPaid = readPayments(value.paid.bill, known);
  const expensesPaid = readPayments(value.paid.expenses, known);
  if (!billPaid || !expensesPaid) return undefined;
  const scale = <T extends { readonly amount: number }>(item: T): T => ({
    ...item,
    amount: item.amount * factor,
  });
  // The limits of the ficha, in cents, once version 1 is turned into them.
  if (
    expenses.some((item) => item.amount * factor > maxExpense) ||
    [...billPaid, ...expensesPaid].some(
      (item) => item.amount * factor > maxPayment,
    )
  )
    return undefined;
  return {
    people,
    mode,
    bill,
    tip,
    expenses: expenses.map(scale),
    paid: { bill: billPaid.map(scale), expenses: expensesPaid.map(scale) },
  };
}

/** Reads what the browser kept, already parsed from JSON. */
export function readStored(value: unknown, now: number): ReadResult {
  if (!isShape(value, ['version', 'changedAt', 'accounts']))
    return { kind: 'invalid' };
  const { version, changedAt } = value;
  if (version !== storageVersion && version !== 1) return { kind: 'invalid' };
  if (typeof changedAt !== 'number' || !Number.isSafeInteger(changedAt))
    return { kind: 'invalid' };
  if (changedAt <= 0 || changedAt - now > maxAheadMilliseconds)
    return { kind: 'invalid' };
  if (now - changedAt > maxAgeMilliseconds) return { kind: 'expired' };
  const accounts =
    version === 1
      ? readLegacyAccounts(value.accounts)
      : readAccounts(value.accounts);
  return accounts ? { kind: 'ok', accounts, changedAt } : { kind: 'invalid' };
}
