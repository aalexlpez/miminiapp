/**
 * Who had to pay what (ficha, «Reparto y pagos» 1, 2 and 4). Everything is
 * in whole minor units; products that can pass 2^53 use BigInt.
 */

export type PersonId = string;

export interface Expense {
  readonly id: string;
  readonly payer: PersonId;
  /** Minor units, greater than zero. */
  readonly amount: number;
  /** In the order of the people list; never empty when it counts. */
  readonly participants: readonly PersonId[];
  readonly concept?: string;
}

/** A debt from one person to another, in minor units. */
export interface Transfer {
  readonly from: PersonId;
  readonly to: PersonId;
  readonly amount: number;
}

/**
 * Equal parts of `total` for `count` people. The leftover minor units go one
 * by one in list order: 100.00 between three is 33.34, 33.33 and 33.33.
 */
export function splitEven(total: number, count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(total / count);
  const extra = total - base * count;
  return Array.from(
    { length: count },
    (_, index) => base + (index < extra ? 1 : 0),
  );
}

/** What each person put minus what they had to pay; the sum is zero. */
export type Balances = ReadonlyMap<PersonId, number>;

export interface BillSplit {
  readonly total: number;
  readonly shares: ReadonlyMap<PersonId, number>;
  readonly balances: Balances;
}

/** One bill: everyone puts something, the total is split between all. */
export function splitBill(
  people: readonly PersonId[],
  contributions: ReadonlyMap<PersonId, number>,
): BillSplit {
  const total = people.reduce(
    (sum, id) => sum + (contributions.get(id) ?? 0),
    0,
  );
  const parts = splitEven(total, people.length);
  const shares = new Map<PersonId, number>();
  const balances = new Map<PersonId, number>();
  people.forEach((id, index) => {
    const share = parts[index] ?? 0;
    shares.set(id, share);
    balances.set(id, (contributions.get(id) ?? 0) - share);
  });
  return { total, shares, balances };
}

export interface ExpensesSplit {
  readonly total: number;
  /** What each person had to pay across all counted expenses. */
  readonly shares: ReadonlyMap<PersonId, number>;
  readonly paid: ReadonlyMap<PersonId, number>;
  readonly balances: Balances;
  /** Parts of each expense, in the order of its participants. */
  readonly parts: ReadonlyMap<string, ReadonlyMap<PersonId, number>>;
  /**
   * Who covers one more minor unit of each expense that does not divide
   * evenly, so the breakdown can say it. Missing when it divides evenly.
   */
  readonly extras: ReadonlyMap<string, readonly PersonId[]>;
}

/** Who got one more minor unit than the rest of an even split. */
export function extraUnits(
  ids: readonly PersonId[],
  parts: readonly number[],
): PersonId[] {
  const low = Math.min(...parts);
  return ids.filter((_, index) => (parts[index] ?? low) > low);
}

/** Several expenses: each one is split between its own participants. */
export function splitExpenses(
  people: readonly PersonId[],
  expenses: readonly Expense[],
): ExpensesSplit {
  const known = new Set(people);
  const shares = new Map<PersonId, number>(people.map((id) => [id, 0]));
  const paid = new Map<PersonId, number>(people.map((id) => [id, 0]));
  const parts = new Map<string, Map<PersonId, number>>();
  const extras = new Map<string, PersonId[]>();
  let total = 0;
  for (const expense of countedExpenses(people, expenses)) {
    const members = people.filter((id) => expense.participants.includes(id));
    const split = splitEven(expense.amount, members.length);
    const own = new Map<PersonId, number>();
    members.forEach((id, index) => {
      const part = split[index] ?? 0;
      own.set(id, part);
      shares.set(id, (shares.get(id) ?? 0) + part);
    });
    parts.set(expense.id, own);
    const extra = extraUnits(members, split);
    if (extra.length > 0) extras.set(expense.id, extra);
    paid.set(expense.payer, (paid.get(expense.payer) ?? 0) + expense.amount);
    total += expense.amount;
  }
  const balances = new Map<PersonId, number>();
  for (const id of people) {
    if (known.has(id))
      balances.set(id, (paid.get(id) ?? 0) - (shares.get(id) ?? 0));
  }
  return { total, shares, paid, balances, parts, extras };
}

/** Expenses that count: a known payer, an amount and at least one participant. */
export function countedExpenses<T extends Expense>(
  people: readonly PersonId[],
  expenses: readonly T[],
): T[] {
  const known = new Set(people);
  return expenses.filter(
    (expense) =>
      expense.amount > 0 &&
      known.has(expense.payer) &&
      expense.participants.some((id) => known.has(id)),
  );
}

/** Adds transfers with the same direction; opposite directions stay apart. */
export function merge(
  transfers: readonly Transfer[],
  people: readonly PersonId[],
): Transfer[] {
  const totals = new Map<string, Transfer>();
  for (const transfer of transfers) {
    if (transfer.amount <= 0 || transfer.from === transfer.to) continue;
    const key = `${transfer.from}\u0000${transfer.to}`;
    const previous = totals.get(key);
    totals.set(key, {
      ...transfer,
      amount: (previous?.amount ?? 0) + transfer.amount,
    });
  }
  const order = new Map(people.map((id, index) => [id, index]));
  return [...totals.values()].sort(
    (a, b) =>
      (order.get(a.from) ?? 0) - (order.get(b.from) ?? 0) ||
      (order.get(a.to) ?? 0) - (order.get(b.to) ?? 0),
  );
}

/**
 * Payments before simplifying, for several expenses: each participant pays
 * back the payer their part of each expense.
 */
export function rawExpenseTransfers(
  people: readonly PersonId[],
  expenses: readonly Expense[],
): Transfer[] {
  const split = splitExpenses(people, expenses);
  const transfers: Transfer[] = [];
  for (const expense of countedExpenses(people, expenses)) {
    for (const [id, part] of split.parts.get(expense.id) ?? []) {
      transfers.push({ from: id, to: expense.payer, amount: part });
    }
  }
  return merge(transfers, people);
}

/**
 * Payments before simplifying, for one bill. Contributions are walked in list
 * order; each one is split between everybody in proportion to the share they
 * still have to cover, with leftover units by largest remainder and list order.
 * Products go through BigInt: amount × share can pass 2^53.
 */
export function rawBillTransfers(
  people: readonly PersonId[],
  contributions: ReadonlyMap<PersonId, number>,
): Transfer[] {
  const { shares } = splitBill(people, contributions);
  const owed = people.map((id) => BigInt(shares.get(id) ?? 0));
  let remaining = owed.reduce((sum, value) => sum + value, 0n);
  const transfers: Transfer[] = [];
  for (const payer of people) {
    const amount = BigInt(contributions.get(payer) ?? 0);
    if (amount === 0n || remaining === 0n) continue;
    const exact = owed.map((quota) => amount * quota);
    const parts = exact.map((value) => value / remaining);
    let leftover = amount - parts.reduce((sum, value) => sum + value, 0n);
    const order = exact
      .map((value, index) => ({ index, rest: value % remaining }))
      .sort((a, b) =>
        a.rest === b.rest ? a.index - b.index : a.rest > b.rest ? -1 : 1,
      );
    for (const { index } of order) {
      if (leftover === 0n) break;
      parts[index] = (parts[index] ?? 0n) + 1n;
      leftover -= 1n;
    }
    parts.forEach((part, index) => {
      owed[index] = (owed[index] ?? 0n) - part;
      const from = people[index];
      if (from !== undefined)
        transfers.push({ from, to: payer, amount: Number(part) });
    });
    remaining -= amount;
  }
  return merge(transfers, people);
}
