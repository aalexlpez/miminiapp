/**
 * The accounts a person is writing and what they add up to (ficha). The two
 * ways of paying share the people and keep their own amounts and
 * their own recorded payments.
 */
import {
  amountIn,
  parseAmount,
  type AmountLocale,
  type AmountProblem,
} from './money';
import { settle, type Settlement } from './settle';
import {
  countedExpenses,
  extraUnits,
  merge,
  rawBillTransfers,
  rawExpenseTransfers,
  splitBill,
  splitExpenses,
  type Balances,
  type PersonId,
  type Transfer,
} from './split';
import {
  percentTip,
  rawTipTransfers,
  splitTip,
  type TipRate,
  type TipSplit,
} from './tip';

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

/** Tip on one bill (D-C5); a fixed amount is kept as typed. */
export type TipSetting =
  | {
      readonly kind: 'percent';
      readonly rate: TipRate;
      readonly payer: PersonId;
    }
  | {
      readonly kind: 'fixed';
      readonly amount: string;
      readonly payer: PersonId;
    };

/** A payment someone already made (D-C7), in minor units. */
export type Payment = Transfer;

export interface Workspace {
  readonly people: readonly Person[];
  readonly mode: Mode;
  /** What each person put in on one bill, as typed. Empty counts as zero. */
  readonly bill: Readonly<Record<PersonId, string>>;
  readonly tip: TipSetting | null;
  readonly expenses: readonly SavedExpense[];
  /** Payments already made, kept apart for each way of paying. */
  readonly paid: Readonly<Record<Mode, readonly Payment[]>>;
}

export const emptyWorkspace: Workspace = {
  people: [],
  mode: 'bill',
  bill: {},
  tip: null,
  expenses: [],
  paid: { bill: [], expenses: [] },
};

export type NameProblem = 'empty' | 'repeated' | 'full';

/**
 * Characters nobody can see, or that turn the rest of the line around (U+202E
 * made «$30» read «03$»): controls, bidirectional marks, zero widths and the
 * soft hyphen (CC-02, ficha v06). The joiners that build an emoji stay.
 */
const invisible =
  /[\p{Cc}\u00ad\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f]/gu;

/**
 * Accents written in one way (NFC), invisible characters gone, spaces trimmed
 * and collapsed.
 */
export function cleanName(text: string): string {
  return text
    .normalize('NFC')
    .replace(/\s/g, ' ')
    .replace(invisible, '')
    .trim()
    .replace(/ +/g, ' ');
}

/**
 * How two names are told apart: without case, and without the joiners that
 * look like nothing next to a letter.
 */
export function nameKey(name: string): string {
  return name.replace(/[\u200c\u200d]/g, '').toLocaleLowerCase();
}

export function nameProblem(
  people: readonly Person[],
  name: string,
): NameProblem | undefined {
  if (name === '') return 'empty';
  if (people.length >= maxPeople) return 'full';
  const key = nameKey(name);
  if (people.some((person) => nameKey(person.name) === key)) {
    return 'repeated';
  }
  return undefined;
}

/**
 * Removing a person takes their amount, the tip they put, the expenses they
 * paid, their parts of the rest and the payments of both ways of paying that
 * include them. An expense left without participants stays, to be fixed.
 */
export function removePerson(space: Workspace, id: PersonId): Workspace {
  const bill = { ...space.bill };
  delete bill[id];
  const keep = (payment: Payment) => payment.from !== id && payment.to !== id;
  return {
    ...space,
    people: space.people.filter((person) => person.id !== id),
    bill,
    tip: space.tip?.payer === id ? null : space.tip,
    expenses: space.expenses
      .filter((expense) => expense.payer !== id)
      .map((expense) => ({
        ...expense,
        participants: expense.participants.filter((member) => member !== id),
      })),
    paid: {
      bill: space.paid.bill.filter(keep),
      expenses: space.paid.expenses.filter(keep),
    },
  };
}

/** Expenses that do not count until someone is assigned to them. */
export function unassignedExpenses(space: Workspace): SavedExpense[] {
  const known = new Set(space.people.map((person) => person.id));
  return space.expenses.filter(
    (expense) =>
      known.has(expense.payer) &&
      !expense.participants.some((member) => known.has(member)),
  );
}

/** Records a payment in the active way of paying. */
export function recordPayment(space: Workspace, payment: Payment): Workspace {
  if (payment.amount <= 0 || payment.from === payment.to) return space;
  return {
    ...space,
    paid: {
      ...space.paid,
      [space.mode]: [...space.paid[space.mode], payment],
    },
  };
}

/** Takes back the recorded payment at `index` of the active way of paying. */
export function unrecordPayment(space: Workspace, index: number): Workspace {
  return {
    ...space,
    paid: {
      ...space.paid,
      [space.mode]: space.paid[space.mode].filter(
        (_, position) => position !== index,
      ),
    },
  };
}

/**
 * Saved accounts as this language reads them (ficha v06): the amounts typed
 * for one bill and a fixed tip take its decimal mark when that is certain.
 */
export function inLanguage(space: Workspace, locale: AmountLocale): Workspace {
  const bill = Object.fromEntries(
    Object.entries(space.bill).map(([id, text]) => [
      id,
      amountIn(text, locale),
    ]),
  );
  const tip =
    space.tip?.kind === 'fixed'
      ? { ...space.tip, amount: amountIn(space.tip.amount, locale) }
      : space.tip;
  return { ...space, bill, tip };
}

/** Whether anything was written in either way of paying. */
export function hasAmounts(space: Workspace): boolean {
  return (
    space.expenses.length > 0 ||
    Object.values(space.bill).some((text) => text.trim() !== '') ||
    (space.tip?.kind === 'fixed' && space.tip.amount.trim() !== '') ||
    space.paid.bill.length > 0 ||
    space.paid.expenses.length > 0
  );
}

/** The tip, worked out from the base total; undefined without a tip. */
export function tipOf(
  space: Workspace,
  base: number,
  locale: AmountLocale,
):
  | { readonly ok: true; readonly tip: number; readonly payer: PersonId }
  | { readonly ok: false; readonly problem: AmountProblem }
  | undefined {
  const setting = space.tip;
  if (setting === null) return undefined;
  if (!space.people.some((person) => person.id === setting.payer)) {
    return undefined;
  }
  if (setting.kind === 'percent') {
    return {
      ok: true,
      tip: percentTip(base, setting.rate),
      payer: setting.payer,
    };
  }
  if (setting.amount.trim() === '') return undefined;
  const parsed = parseAmount(setting.amount, locale);
  return parsed.ok
    ? { ok: true, tip: parsed.minor, payer: setting.payer }
    : parsed;
}

export type Evaluation =
  | { readonly kind: 'need-people' }
  | { readonly kind: 'empty' }
  | {
      readonly kind: 'invalid';
      readonly problems: ReadonlyMap<PersonId, AmountProblem>;
      readonly tipProblem: AmountProblem | undefined;
    }
  | {
      readonly kind: 'ready';
      readonly total: number;
      readonly put: ReadonlyMap<PersonId, number>;
      readonly shares: ReadonlyMap<PersonId, number>;
      readonly balances: Balances;
      /** One equal share, when every share is the same. */
      readonly perPerson: number | undefined;
      /** Who covers one more minor unit when a bill does not divide evenly. */
      readonly rounding: readonly PersonId[];
      /** The same for each expense that does not divide evenly. */
      readonly expenseRounding: ReadonlyMap<string, readonly PersonId[]>;
      /** The tip of one bill, with its parts; included in total and shares. */
      readonly tip: TipSplit | undefined;
      /** Payments before simplifying, before any payment was recorded. */
      readonly raw: readonly Transfer[];
      /** The fewest payments before any payment was recorded. */
      readonly settlement: Settlement;
      /** Recorded payments of the active way of paying, between known people. */
      readonly recorded: readonly Payment[];
      /** What each person sent and received in recorded payments. */
      readonly sent: ReadonlyMap<PersonId, number>;
      readonly received: ReadonlyMap<PersonId, number>;
      /** Balances once recorded payments count; the sum is still zero. */
      readonly remaining: Balances;
      /** The fewest payments still to make. */
      readonly pending: Settlement;
      /** Recorded payments left everyone square: «Listo, quedaron a mano». */
      readonly done: boolean;
    };

/** Problems of the amounts typed for one bill; empty is zero. */
export function billProblems(
  space: Workspace,
  locale: AmountLocale,
): Map<PersonId, AmountProblem> {
  const problems = new Map<PersonId, AmountProblem>();
  for (const person of space.people) {
    const text = space.bill[person.id] ?? '';
    if (text.trim() === '') continue;
    const parsed = parseAmount(text, locale);
    if (!parsed.ok) problems.set(person.id, parsed.problem);
  }
  return problems;
}

interface Core {
  readonly total: number;
  readonly put: ReadonlyMap<PersonId, number>;
  readonly shares: ReadonlyMap<PersonId, number>;
  readonly balances: Balances;
  readonly rounding: readonly PersonId[];
  readonly expenseRounding: ReadonlyMap<string, readonly PersonId[]>;
  readonly tip: TipSplit | undefined;
  readonly raw: readonly Transfer[];
}

export function evaluate(space: Workspace, locale: AmountLocale): Evaluation {
  if (space.people.length < 2) return { kind: 'need-people' };
  const ids = space.people.map((person) => person.id);
  let core: Core;
  if (space.mode === 'bill') {
    const problems = billProblems(space, locale);
    const put = new Map<PersonId, number>();
    for (const id of ids) {
      const parsed = parseAmount(space.bill[id] ?? '', locale);
      put.set(id, parsed.ok ? parsed.minor : 0);
    }
    const base = ids.reduce((sum, id) => sum + (put.get(id) ?? 0), 0);
    const tipped = tipOf(space, base, locale);
    const tipProblem = tipped?.ok === false ? tipped.problem : undefined;
    if (problems.size > 0 || tipProblem !== undefined) {
      return { kind: 'invalid', problems, tipProblem };
    }
    if (base === 0) return { kind: 'empty' };
    const split = splitBill(ids, put);
    const baseShares = ids.map((id) => split.shares.get(id) ?? 0);
    if (tipped?.ok === true && tipped.tip > 0) {
      const tip = splitTip(ids, base, tipped.tip, tipped.payer);
      const paid = new Map(put);
      paid.set(tip.payer, (paid.get(tip.payer) ?? 0) + tip.tip);
      const balances = new Map<PersonId, number>();
      for (const id of ids) {
        balances.set(id, (paid.get(id) ?? 0) - (tip.shares.get(id) ?? 0));
      }
      core = {
        total: base + tip.tip,
        put: paid,
        shares: tip.shares,
        balances,
        rounding: extraUnits(ids, baseShares),
        expenseRounding: new Map(),
        tip,
        raw: merge(
          [...rawBillTransfers(ids, put), ...rawTipTransfers(tip)],
          ids,
        ),
      };
    } else {
      core = {
        total: split.total,
        put,
        shares: split.shares,
        balances: split.balances,
        rounding: extraUnits(ids, baseShares),
        expenseRounding: new Map(),
        tip: undefined,
        raw: rawBillTransfers(ids, put),
      };
    }
  } else {
    const expenses = countedExpenses(ids, space.expenses);
    if (expenses.length === 0) return { kind: 'empty' };
    const split = splitExpenses(ids, expenses);
    core = {
      total: split.total,
      put: split.paid,
      shares: split.shares,
      balances: split.balances,
      rounding: [],
      expenseRounding: split.extras,
      tip: undefined,
      raw: rawExpenseTransfers(ids, expenses),
    };
  }
  const values = ids.map((id) => core.shares.get(id) ?? 0);
  const low = Math.min(...values);
  const known = new Set(ids);
  const recorded = space.paid[space.mode].filter(
    (payment) =>
      payment.amount > 0 && known.has(payment.from) && known.has(payment.to),
  );
  const sent = new Map<PersonId, number>(ids.map((id) => [id, 0]));
  const received = new Map<PersonId, number>(ids.map((id) => [id, 0]));
  for (const { from, to, amount } of recorded) {
    sent.set(from, (sent.get(from) ?? 0) + amount);
    received.set(to, (received.get(to) ?? 0) + amount);
  }
  const remaining = new Map<PersonId, number>();
  for (const id of ids) {
    remaining.set(
      id,
      (core.balances.get(id) ?? 0) +
        (sent.get(id) ?? 0) -
        (received.get(id) ?? 0),
    );
  }
  const pending = settle(remaining);
  return {
    kind: 'ready',
    ...core,
    perPerson: values.every((value) => value === low) ? low : undefined,
    settlement: settle(core.balances),
    recorded,
    sent,
    received,
    remaining,
    pending,
    done: recorded.length > 0 && pending.transfers.length === 0,
  };
}

/**
 * «That amount looks off» (ficha, «Entradas y límites»): at least 100 times
 * the median of the other positive amounts. It warns; it never blocks.
 */
export function isUnusual(value: number, others: readonly number[]): boolean {
  const positive = others.filter((other) => other > 0).sort((a, b) => a - b);
  if (value <= 0 || positive.length === 0) return false;
  const middle = Math.floor(positive.length / 2);
  // Twice the median keeps the comparison in whole numbers.
  const twiceMedian =
    positive.length % 2 === 1
      ? 2 * positive[middle]!
      : positive[middle - 1]! + positive[middle]!;
  return 2 * value >= 100 * twiceMedian;
}

/** People of one bill whose amount looks off next to the others. */
export function unusualBill(
  space: Workspace,
  locale: AmountLocale,
): Set<PersonId> {
  const unusual = new Set<PersonId>();
  const amounts = space.people.map((person) => {
    const parsed = parseAmount(space.bill[person.id] ?? '', locale);
    return { id: person.id, value: parsed.ok ? parsed.minor : 0 };
  });
  for (const { id, value } of amounts) {
    const others = amounts
      .filter((entry) => entry.id !== id)
      .map((entry) => entry.value);
    if (isUnusual(value, others)) unusual.add(id);
  }
  return unusual;
}

/** An expense amount that looks off next to the saved expenses. */
export function unusualExpense(
  space: Workspace,
  amount: number,
  except?: string,
): boolean {
  return isUnusual(
    amount,
    space.expenses
      .filter((expense) => expense.id !== except)
      .map((expense) => expense.amount),
  );
}
