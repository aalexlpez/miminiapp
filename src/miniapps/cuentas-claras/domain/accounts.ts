/**
 * The accounts a person is writing and what they add up to (ficha v02). The
 * two ways of paying share people and currency and keep their own amounts.
 */
import {
  parseAmount,
  type AmountLocale,
  type AmountProblem,
  type Currency,
} from './money';
import { settle, type Settlement } from './settle';
import {
  countedExpenses,
  rawBillTransfers,
  rawExpenseTransfers,
  splitBill,
  splitExpenses,
  type Balances,
  type PersonId,
  type Transfer,
} from './split';

export const maxPeople = 15;
export const maxExpenses = 100;

export type Mode = 'bill' | 'expenses';

export interface Person {
  readonly id: PersonId;
  readonly name: string;
}

export interface SavedExpense {
  readonly id: string;
  readonly payer: PersonId;
  /** Minor units, greater than zero. */
  readonly amount: number;
  readonly participants: readonly PersonId[];
  /** What the person wrote; may be empty. */
  readonly concept: string;
  /** Concept of an example, translated when shown. */
  readonly conceptKey?: string;
}

export interface Workspace {
  readonly people: readonly Person[];
  readonly currency: Currency | null;
  readonly mode: Mode;
  /** What each person put in on one bill, as typed. Empty counts as zero. */
  readonly bill: Readonly<Record<PersonId, string>>;
  readonly expenses: readonly SavedExpense[];
}

export const emptyWorkspace: Workspace = {
  people: [],
  currency: null,
  mode: 'bill',
  bill: {},
  expenses: [],
};

export type NameProblem = 'empty' | 'repeated' | 'full';

/** Spaces trimmed and collapsed; names are told apart without case. */
export function cleanName(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function nameProblem(
  people: readonly Person[],
  name: string,
): NameProblem | undefined {
  if (name === '') return 'empty';
  if (people.length >= maxPeople) return 'full';
  const key = name.toLocaleLowerCase();
  if (people.some((person) => person.name.toLocaleLowerCase() === key)) {
    return 'repeated';
  }
  return undefined;
}

/** Removing a person takes their amount, their expenses and their parts. */
export function removePerson(space: Workspace, id: PersonId): Workspace {
  const bill = { ...space.bill };
  delete bill[id];
  return {
    ...space,
    people: space.people.filter((person) => person.id !== id),
    bill,
    expenses: space.expenses
      .filter((expense) => expense.payer !== id)
      .map((expense) => ({
        ...expense,
        participants: expense.participants.filter((member) => member !== id),
      })),
  };
}

/** The currency can change only while both ways of paying are empty. */
export function hasAmounts(space: Workspace): boolean {
  return (
    space.expenses.length > 0 ||
    Object.values(space.bill).some((text) => text.trim() !== '')
  );
}

export type Evaluation =
  | { readonly kind: 'need-people' }
  | { readonly kind: 'need-currency' }
  | { readonly kind: 'empty' }
  | {
      readonly kind: 'invalid';
      readonly problems: ReadonlyMap<PersonId, AmountProblem>;
    }
  | {
      readonly kind: 'ready';
      readonly currency: Currency;
      readonly total: number;
      readonly put: ReadonlyMap<PersonId, number>;
      readonly shares: ReadonlyMap<PersonId, number>;
      readonly balances: Balances;
      /** One equal share, when every share is the same. */
      readonly perPerson: number | undefined;
      /** Who covers one more minor unit when a bill does not divide evenly. */
      readonly rounding: readonly PersonId[];
      readonly raw: readonly Transfer[];
      readonly settlement: Settlement;
    };

/** Problems of the amounts typed for one bill; empty is zero. */
export function billProblems(
  space: Workspace,
  locale: AmountLocale,
): Map<PersonId, AmountProblem> {
  const problems = new Map<PersonId, AmountProblem>();
  if (space.currency === null) return problems;
  for (const person of space.people) {
    const text = space.bill[person.id] ?? '';
    if (text.trim() === '') continue;
    const parsed = parseAmount(text, space.currency, locale);
    if (!parsed.ok) problems.set(person.id, parsed.problem);
  }
  return problems;
}

export function evaluate(space: Workspace, locale: AmountLocale): Evaluation {
  if (space.people.length < 2) return { kind: 'need-people' };
  if (space.currency === null) return { kind: 'need-currency' };
  const currency = space.currency;
  const ids = space.people.map((person) => person.id);
  if (space.mode === 'bill') {
    const problems = billProblems(space, locale);
    if (problems.size > 0) return { kind: 'invalid', problems };
    const put = new Map<PersonId, number>();
    for (const id of ids) {
      const parsed = parseAmount(space.bill[id] ?? '', currency, locale);
      put.set(id, parsed.ok ? parsed.minor : 0);
    }
    const split = splitBill(ids, put);
    if (split.total === 0) return { kind: 'empty' };
    const values = [...split.shares.values()];
    const low = Math.min(...values);
    return {
      kind: 'ready',
      currency,
      total: split.total,
      put,
      shares: split.shares,
      balances: split.balances,
      perPerson: values.every((value) => value === low) ? low : undefined,
      rounding: ids.filter((id) => (split.shares.get(id) ?? 0) > low),
      raw: rawBillTransfers(ids, put),
      settlement: settle(split.balances),
    };
  }
  const expenses = countedExpenses(ids, space.expenses);
  if (expenses.length === 0) return { kind: 'empty' };
  const split = splitExpenses(ids, expenses);
  return {
    kind: 'ready',
    currency,
    total: split.total,
    put: split.paid,
    shares: split.shares,
    balances: split.balances,
    perPerson: undefined,
    rounding: [],
    raw: rawExpenseTransfers(ids, expenses),
    settlement: settle(split.balances),
  };
}
