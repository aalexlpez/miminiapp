/**
 * The whole calculation contract of the ficha (CC-01/I2): tip, rounding that
 * can be explained, recorded payments, unusual amounts and properties that
 * must hold for any accounts. Expected values are worked out by hand or by
 * independent reconciliation, never by calling the code under test twice.
 */
import { describe, expect, it } from 'vitest';
import {
  emptyWorkspace,
  evaluate,
  isUnusual,
  maxExpenses,
  maxPeople,
  recordPayment,
  removePerson,
  unassignedExpenses,
  unrecordPayment,
  unusualBill,
  unusualExpense,
  type Evaluation,
  type Payment,
  type SavedExpense,
  type TipSetting,
  type Workspace,
} from '../domain/accounts';
import { maxUnits, parseAmount } from '../domain/money';
import { maxSettlePeople } from '../domain/settle';
import type { Transfer } from '../domain/split';
import { percentTip, tipRates } from '../domain/tip';
import { exampleWorkspace } from '../examples';

type Ready = Extract<Evaluation, { kind: 'ready' }>;

function ready(space: Workspace): Ready {
  const result = evaluate(space, 'es');
  if (result.kind !== 'ready') throw new Error(`Not ready: ${result.kind}`);
  return result;
}

const trio = (bill: Record<string, string>, tip: TipSetting | null = null) =>
  ({
    ...emptyWorkspace,
    people: [
      { id: 'a', name: 'Ana' },
      { id: 'b', name: 'Beto' },
      { id: 'c', name: 'Carla' },
    ],
    currency: 'MXN',
    bill,
    tip,
  }) satisfies Workspace;

describe('tip on one bill (D-C5)', () => {
  it('splits the ficha example: 100 MXN among three with 10 %', () => {
    const result = ready(
      trio(
        { a: '100', b: '', c: '' },
        { kind: 'percent', rate: 10, payer: 'a' },
      ),
    );
    expect(result.total).toBe(11_000);
    expect([...result.shares.values()]).toEqual([3_667, 3_667, 3_666]);
    expect([...(result.tip?.parts.values() ?? [])]).toEqual([333, 334, 333]);
    // «Por redondeo, a Beto le toca un centavo más de propina».
    expect(result.tip?.extra).toEqual(['b']);
    // The base split explains its own extra cent: Ana covers 33.34.
    expect(result.rounding).toEqual(['a']);
    expect(result.put.get('a')).toBe(11_000);
  });

  it.each([
    // base in minor units, rate, tip rounded to the nearest unit, ties up
    [10_000, 10, 1_000],
    [10_000, 15, 1_500],
    [5, 10, 1], // 0.5 → 1
    [4, 10, 0], // 0.4 → 0
    [10, 15, 2], // 1.5 → 2
    [15, 15, 2], // 2.25 → 2
    [123_456, 15, 18_518], // 18,518.4 → 18,518
    [1_500_000_000_000, 15, 225_000_000_000], // 15 people at the largest amount
  ] as const)('%i at %i %% is %i', (base, rate, tip) => {
    expect(percentTip(base, rate)).toBe(tip);
  });

  it('accepts a fixed tip typed in the currency format', () => {
    const result = ready(
      trio(
        { a: '90', b: '30', c: '' },
        { kind: 'fixed', amount: '30', payer: 'c' },
      ),
    );
    expect(result.total).toBe(15_000);
    expect([...result.shares.values()]).toEqual([5_000, 5_000, 5_000]);
    expect([...result.balances.values()]).toEqual([4_000, -2_000, -2_000]);
    expect(result.tip?.extra).toEqual([]);
  });

  it('waits for a fixed tip written wrong, and ignores an empty one', () => {
    const wrong = evaluate(
      trio({ a: '90' }, { kind: 'fixed', amount: '1,5', payer: 'c' }),
      'es',
    );
    expect(wrong).toMatchObject({ kind: 'invalid', tipProblem: 'separator' });
    const empty = ready(
      trio({ a: '90' }, { kind: 'fixed', amount: ' ', payer: 'c' }),
    );
    expect(empty.total).toBe(9_000);
    expect(empty.tip).toBeUndefined();
  });

  it('sends each tip part to the tip payer before simplifying', () => {
    const result = ready(
      trio(
        { a: '100', b: '', c: '' },
        { kind: 'percent', rate: 10, payer: 'c' },
      ),
    );
    // Base: b and c pay Ana 33.33 each; tip: Ana and Beto pay Carla.
    expect(result.raw).toEqual([
      { from: 'a', to: 'c', amount: 333 },
      { from: 'b', to: 'a', amount: 3_333 },
      { from: 'b', to: 'c', amount: 334 },
      { from: 'c', to: 'a', amount: 3_333 },
    ]);
    expect(applied(result.balances, result.settlement.transfers)).toEqual([
      0, 0, 0,
    ]);
  });

  it('drops the tip of a person who is removed', () => {
    const space = trio({ a: '100' }, { kind: 'percent', rate: 15, payer: 'b' });
    expect(removePerson(space, 'b').tip).toBeNull();
    expect(removePerson(space, 'c').tip).toEqual(space.tip);
  });
});

describe('rounding the breakdown can explain', () => {
  it('names who covers the extra cent of each expense', () => {
    const space: Workspace = {
      ...trio({}),
      mode: 'expenses',
      expenses: [
        expense('g1', 'a', 10_000, ['a', 'b', 'c']),
        expense('g2', 'b', 200, ['b', 'c']),
        expense('g3', 'c', 101, ['a', 'b', 'c']),
      ],
    };
    const result = ready(space);
    expect([...result.expenseRounding]).toEqual([
      ['g1', ['a']],
      ['g3', ['a', 'b']],
    ]);
    // 33.34 + 1.00 + 0.34 for Ana; Total and Repartido match.
    expect(result.shares.get('a')).toBe(3_334 + 34);
    expect(sum(result.shares.values())).toBe(result.total);
  });

  it('leaves an expense without participants out until someone is assigned', () => {
    const space: Workspace = {
      ...trio({}),
      mode: 'expenses',
      expenses: [
        expense('g1', 'a', 9_000, ['a', 'b', 'c']),
        expense('g2', 'a', 5_000, ['c']),
      ],
    };
    const without = removePerson(space, 'c');
    expect(unassignedExpenses(without).map((item) => item.id)).toEqual(['g2']);
    const result = ready(without);
    expect(result.total).toBe(9_000);
    expect([...result.balances.values()]).toEqual([4_500, -4_500]);
  });
});

describe('recorded payments (D-C7)', () => {
  const dinner = exampleWorkspace('cena');
  const fer: Payment = { from: 'cena-6', to: 'cena-1', amount: 20_000 };
  const eli: Payment = { from: 'cena-5', to: 'cena-2', amount: 10_000 };

  it('leave only the payments still to make, then «all square»', () => {
    const one = ready(recordPayment(dinner, fer));
    expect(one.pending.transfers).toEqual([eli]);
    expect(one.done).toBe(false);
    // The comparison with payments before simplifying stays as it was.
    expect(one.settlement.transfers).toEqual([fer, eli]);
    expect(one.sent.get('cena-6')).toBe(20_000);
    expect(one.received.get('cena-1')).toBe(20_000);
    const both = ready(recordPayment(recordPayment(dinner, fer), eli));
    expect(both.pending.transfers).toEqual([]);
    expect([...both.remaining.values()].every((value) => value === 0)).toBe(
      true,
    );
    expect(both.done).toBe(true);
  });

  it('can be taken back', () => {
    const space = unrecordPayment(recordPayment(dinner, fer), 0);
    expect(space.paid.bill).toEqual([]);
    expect(ready(space).pending.transfers).toEqual([fer, eli]);
  });

  it('keep counting after edits and minimise only what is pending', () => {
    const paid = recordPayment(dinner, fer);
    // Fer turns out to have put 100 MXN: Fer was owed 100 back.
    const edited = ready({ ...paid, bill: { ...paid.bill, 'cena-6': '100' } });
    expect(edited.total).toBe(130_000);
    expect(edited.recorded).toEqual([fer]);
    expect(sum(edited.remaining.values())).toBe(0);
    expect(applied(edited.remaining, edited.pending.transfers)).toEqual([
      0, 0, 0, 0, 0, 0,
    ]);
    expect(edited.done).toBe(false);
  });

  it('turn an overpayment into payments back', () => {
    const result = ready(recordPayment(dinner, { ...fer, amount: 30_000 }));
    // Ana got 100 too many, Beto still waits for 100, Eli still owes 100 and
    // Fer paid 100 too many: largest debt to largest credit, in list order.
    expect([...result.remaining.values()]).toEqual([
      -10_000, 10_000, 0, 0, -10_000, 10_000,
    ]);
    expect(result.pending.transfers).toEqual([
      { from: 'cena-1', to: 'cena-2', amount: 10_000 },
      { from: 'cena-5', to: 'cena-6', amount: 10_000 },
    ]);
  });

  it('belong to their own way of paying and go with a removed person', () => {
    const paid = recordPayment(dinner, fer);
    const other = ready({
      ...paid,
      mode: 'expenses',
      expenses: [expense('g1', 'cena-1', 600, ['cena-1', 'cena-6'])],
    });
    expect(other.recorded).toEqual([]);
    expect(removePerson(paid, 'cena-6').paid.bill).toEqual([]);
    expect(removePerson(paid, 'cena-3').paid.bill).toEqual([fer]);
  });

  it('ignore empty or circular payments', () => {
    expect(recordPayment(dinner, { ...fer, amount: 0 })).toBe(dinner);
    expect(recordPayment(dinner, { ...fer, to: fer.from })).toBe(dinner);
  });
});

describe('«That amount looks off»', () => {
  it.each([
    [20_000, [100, 200, 300], true], // median 200 → from 20,000
    [19_999, [100, 200, 300], false],
    [25_000, [100, 200, 300, 400], true], // median 250 → from 25,000
    [24_999, [100, 200, 300, 400], false],
    [50_000, [0, 0, 500], true], // zeros are not counted
    [50_000, [], false], // nothing to compare with
    [0, [1], false],
  ] as const)('%i next to %j is %s', (value, others, expected) => {
    expect(isUnusual(value, others)).toBe(expected);
  });

  it('marks the amount of one bill and of a new expense', () => {
    expect([...unusualBill(trio({ a: '300', b: '2', c: '' }), 'es')]).toEqual([
      'a',
    ]);
    const space: Workspace = {
      ...trio({}),
      expenses: [expense('g1', 'a', 1_000, ['a', 'b'])],
    };
    expect(unusualExpense(space, 100_000)).toBe(true);
    expect(unusualExpense(space, 100_000, 'g1')).toBe(false);
  });
});

describe('limits', () => {
  it('reads up to 100,000,000 units per entry, also as a sum', () => {
    expect(parseAmount('100000000', 'MXN', 'es')).toEqual({
      ok: true,
      minor: maxUnits * 100,
    });
    expect(parseAmount('100000000.01', 'MXN', 'es')).toEqual({
      ok: false,
      problem: 'range',
    });
    expect(parseAmount('60000000+40000001', 'CLP', 'es')).toEqual({
      ok: false,
      problem: 'range',
    });
  });

  it('settles 15 people with 100 expenses at the largest amount, fast', () => {
    const space = largest();
    const start = performance.now();
    const result = ready(space);
    const elapsed = performance.now() - start;
    expect(result.total).toBe(maxExpenses * maxUnits * 100);
    expect(Number.isSafeInteger(result.total)).toBe(true);
    expect(sum(result.balances.values())).toBe(0);
    expect(applied(result.balances, result.settlement.transfers)).toEqual(
      Array.from({ length: maxPeople }, () => 0),
    );
    // Generous budget for slow CI machines; the measurement goes in the plan.
    expect(elapsed).toBeLessThan(1_000);
  });

  it('keeps the exact search within its 15 people', () => {
    expect(maxSettlePeople).toBe(maxPeople);
  });
});

describe('properties of any accounts', () => {
  it('always add up, reconcile and reach the fewest payments', () => {
    const random = seeded(2026);
    for (let round = 0; round < 400; round++) {
      const space = randomWorkspace(random);
      const result = evaluate(space, 'es');
      if (result.kind !== 'ready') continue;
      const ids = space.people.map((person) => person.id);

      // Total, Repartido and what was put all match; balances sum to zero.
      expect(sum(result.shares.values())).toBe(result.total);
      expect(sum(result.put.values())).toBe(result.total);
      expect(sum(result.balances.values())).toBe(0);
      for (const id of ids) {
        expect(result.balances.get(id)).toBe(
          (result.put.get(id) ?? 0) - (result.shares.get(id) ?? 0),
        );
      }

      // Payments before simplifying are positive, merged by direction, and
      // take everyone from what they put to their share.
      const keys = new Set<string>();
      for (const transfer of result.raw) {
        expect(transfer.amount).toBeGreaterThan(0);
        expect(transfer.from).not.toBe(transfer.to);
        const key = `${transfer.from}>${transfer.to}`;
        expect(keys.has(key)).toBe(false);
        keys.add(key);
      }
      expect(applied(result.balances, result.raw)).toEqual(ids.map(() => 0));

      // The fewest payments: zero at the end, one per person with a balance
      // minus one per independent group, never more than before simplifying.
      const { transfers, groups } = result.settlement;
      expect(applied(result.balances, transfers)).toEqual(ids.map(() => 0));
      const owing = ids.filter((id) => result.balances.get(id) !== 0);
      expect(transfers).toHaveLength(owing.length - groups.length);
      for (const group of groups) {
        expect(sum(group.map((id) => result.balances.get(id) ?? 0))).toBe(0);
      }
      expect(transfers.length).toBeLessThanOrEqual(result.raw.length);
      if (owing.length <= 6) {
        expect(transfers).toHaveLength(
          fewestPayments(owing.map((id) => result.balances.get(id) ?? 0)),
        );
      }

      // Recorded payments move balances and the rest is settled again.
      expect(sum(result.remaining.values())).toBe(0);
      expect(applied(result.remaining, result.pending.transfers)).toEqual(
        ids.map(() => 0),
      );

      // Same accounts, same answer.
      expect(evaluate(space, 'es')).toEqual(result);
    }
  });

  it('give each person of an expense an equal part, give or take one unit', () => {
    const random = seeded(99);
    for (let round = 0; round < 200; round++) {
      const space = randomWorkspace(random, 'expenses');
      const result = evaluate(space, 'es');
      if (result.kind !== 'ready') continue;
      for (const item of space.expenses) {
        const members = space.people
          .map((person) => person.id)
          .filter((id) => item.participants.includes(id));
        if (members.length === 0) continue;
        const low = Math.floor(item.amount / members.length);
        const extra = result.expenseRounding.get(item.id) ?? [];
        // The extra units go to the first people of the list.
        expect(extra).toEqual(
          members.slice(0, item.amount - low * members.length),
        );
      }
    }
  });
});

// ---- Helpers -------------------------------------------------------------

function expense(
  id: string,
  payer: string,
  amount: number,
  participants: readonly string[],
): SavedExpense {
  return { id, payer, amount, participants, concept: '' };
}

function sum(values: Iterable<number>): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

/** Balances after making the transfers: debtors pay, creditors receive. */
function applied(
  balances: ReadonlyMap<string, number>,
  transfers: readonly Transfer[],
): number[] {
  const after = new Map(balances);
  for (const { from, to, amount } of transfers) {
    after.set(from, (after.get(from) ?? 0) + amount);
    after.set(to, (after.get(to) ?? 0) - amount);
  }
  return [...after.values()];
}

/**
 * Independent oracle: the fewest transfers found by trying every way of
 * letting one person settle with another, for small groups.
 */
function fewestPayments(values: readonly number[]): number {
  const memo = new Map<string, number>();
  const search = (state: number[]): number => {
    const start = state.findIndex((value) => value !== 0);
    if (start === -1) return 0;
    const key = state.join(',');
    const known = memo.get(key);
    if (known !== undefined) return known;
    let best = Infinity;
    for (let other = start + 1; other < state.length; other++) {
      if (state[other]! * state[start]! < 0) {
        const next = [...state];
        next[other] = next[other]! + next[start]!;
        next[start] = 0;
        best = Math.min(best, 1 + search(next));
      }
    }
    memo.set(key, best);
    return best;
  };
  return search([...values]);
}

function seeded(start: number): () => number {
  let seed = start;
  return () => {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    return seed / 2_147_483_648;
  };
}

function randomWorkspace(
  random: () => number,
  mode?: Workspace['mode'],
): Workspace {
  const count = 2 + Math.floor(random() * (maxPeople - 1));
  const people = Array.from({ length: count }, (_, index) => ({
    id: `p${index}`,
    name: `P${index}`,
  }));
  const ids = people.map((person) => person.id);
  const amount = () => {
    const pick = random();
    if (pick < 0.05) return maxUnits * 100; // the largest entry
    if (pick < 0.2) return 0;
    if (pick < 0.6) return 1 + Math.floor(random() * 10_000); // a few pesos
    return 1 + Math.floor(random() * maxUnits * 100);
  };
  const chosen = mode ?? (random() < 0.5 ? 'bill' : 'expenses');
  const bill = Object.fromEntries(
    ids.map((id) => {
      const minor = amount();
      return [
        id,
        `${Math.floor(minor / 100)}.${String(minor % 100).padStart(2, '0')}`,
      ];
    }),
  );
  const expenses = Array.from(
    { length: Math.floor(random() * 12) },
    (_, index) => {
      const members = ids.filter(() => random() < 0.6);
      return expense(
        `g${index}`,
        ids[Math.floor(random() * ids.length)]!,
        Math.max(1, amount()),
        members,
      );
    },
  );
  const tip: TipSetting | null =
    random() < 0.5
      ? null
      : random() < 0.5
        ? {
            kind: 'percent',
            rate: tipRates[Math.floor(random() * tipRates.length)]!,
            payer: ids[Math.floor(random() * ids.length)]!,
          }
        : {
            kind: 'fixed',
            amount: String(Math.floor(random() * 500)),
            payer: ids[Math.floor(random() * ids.length)]!,
          };
  // A few payments already made, between random people.
  const payments: Payment[] = Array.from(
    { length: Math.floor(random() * 3) },
    () => ({
      from: ids[Math.floor(random() * ids.length)]!,
      to: ids[Math.floor(random() * ids.length)]!,
      amount: 1 + Math.floor(random() * 100_000),
    }),
  ).filter((payment) => payment.from !== payment.to);
  return {
    ...emptyWorkspace,
    people,
    currency: 'MXN',
    mode: chosen,
    bill,
    tip,
    expenses,
    paid: {
      bill: chosen === 'bill' ? payments : [],
      expenses: chosen === 'expenses' ? payments : [],
    },
  };
}

/** 15 people and 100 expenses at the largest amount. */
function largest(): Workspace {
  const people = Array.from({ length: maxPeople }, (_, index) => ({
    id: `p${index}`,
    name: `P${index}`,
  }));
  const ids = people.map((person) => person.id);
  return {
    ...emptyWorkspace,
    people,
    currency: 'MXN',
    mode: 'expenses',
    expenses: Array.from({ length: maxExpenses }, (_, index) =>
      expense(
        `g${index}`,
        ids[(index * 7) % ids.length]!,
        maxUnits * 100,
        ids.filter((_, member) => (member + index) % 3 !== 0),
      ),
    ),
  };
}
