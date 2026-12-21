/** Saved accounts (ADR-MMA-029): the closed schema and the 30-day expiry. */
import { describe, expect, it } from 'vitest';
import {
  emptyWorkspace,
  maxExpenses,
  type Workspace,
} from '../domain/accounts';
import { centsPerUnit, maxUnits } from '../domain/money';
import {
  isBlank,
  maxAgeMilliseconds,
  readAccounts,
  readStored,
  toStored,
} from '../domain/stored';
import { exampleWorkspace } from '../examples';

const now = Date.UTC(2026, 11, 10, 12);
// The trip as a person would write it: concepts typed, not example keys.
const typed = exampleWorkspace('viaje');
const trip: Workspace = {
  ...typed,
  expenses: typed.expenses.map(({ conceptKey, ...expense }) => ({
    ...expense,
    concept: conceptKey ?? '',
  })),
  tip: { kind: 'percent', rate: 10, payer: 'viaje-2' },
  bill: { 'viaje-1': '470', 'viaje-3': '' },
  paid: {
    bill: [],
    expenses: [{ from: 'viaje-4', to: 'viaje-1', amount: 50000 }],
  },
};

/** What `JSON.parse` gives back for what was saved. */
const roundTrip = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value));

const withAccounts = (change: (accounts: Record<string, unknown>) => void) => {
  const stored = roundTrip(toStored(trip, now)) as {
    accounts: Record<string, unknown>;
  };
  change(stored.accounts);
  return readStored(stored, now);
};

describe('saved accounts', () => {
  it('read back exactly what was saved, in both ways of paying', () => {
    expect(readStored(roundTrip(toStored(trip, now)), now)).toEqual({
      kind: 'ok',
      accounts: trip,
      changedAt: now,
    });
    const dinner = exampleWorkspace('cena');
    expect(readStored(roundTrip(toStored(dinner, now)), now)).toMatchObject({
      kind: 'ok',
      accounts: dinner,
    });
  });

  it('keep a fixed tip as typed', () => {
    const fixed: Workspace = {
      ...trip,
      tip: { kind: 'fixed', amount: '12.5', payer: 'viaje-1' },
    };
    expect(readAccounts(roundTrip(fixed))).toEqual(fixed);
  });

  it('turn a sum saved before the ficha v05 into its total', () => {
    const summed = {
      ...trip,
      bill: { 'viaje-1': '350+120', 'viaje-3': '12,5+3' },
      tip: { kind: 'fixed', amount: '10+2.5', payer: 'viaje-1' },
    };
    expect(readAccounts(roundTrip(summed))).toEqual({
      ...trip,
      bill: { 'viaje-1': '470', 'viaje-3': '15,50' },
      tip: { kind: 'fixed', amount: '12.50', payer: 'viaje-1' },
    });
  });

  it('expire after 30 days without changes', () => {
    const saved = roundTrip(toStored(trip, now));
    expect(readStored(saved, now + maxAgeMilliseconds).kind).toBe('ok');
    expect(readStored(saved, now + maxAgeMilliseconds + 1)).toEqual({
      kind: 'expired',
    });
  });

  it.each([
    ['not an object', null],
    ['an array', []],
    ['another version', { ...toStored(trip, now), version: 3 }],
    ['no date', { version: 2, accounts: trip }],
    ['a date as text', { ...toStored(trip, now), changedAt: '2026-12-10' }],
    ['a date before 1970', { ...toStored(trip, now), changedAt: -1 }],
    ['an extra field', { ...toStored(trip, now), owner: 'Ana' }],
  ])('discard what is %s', (_, value) => {
    expect(readStored(roundTrip(value), now)).toEqual({ kind: 'invalid' });
  });

  it.each<[string, (accounts: Record<string, unknown>) => void]>([
    ['an unknown field', (a) => (a.notes = 'x')],
    ['a missing field', (a) => delete a.tip],
    ['a currency, gone since the single $', (a) => (a.currency = 'MXN')],
    ['an unknown way of paying', (a) => (a.mode = 'cuotas')],
    [
      'repeated names',
      (a) => (a.people = [...(a.people as object[]), { id: 'x', name: 'ana' }]),
    ],
    [
      'a name with extra spaces',
      (a) => ((a.people as { name: string }[])[0]!.name = ' Ana'),
    ],
    [
      'more than 15 people',
      (a) =>
        (a.people = Array.from({ length: 16 }, (_, i) => ({
          id: `p${i}`,
          name: `P${i}`,
        }))),
    ],
    ['a bill amount of someone unknown', (a) => (a.bill = { nadie: '10' })],
    ['a bill amount that is not text', (a) => (a.bill = { 'viaje-1': 10 })],
    [
      'a tip rate outside 10 and 15',
      (a) => (a.tip = { kind: 'percent', rate: 12, payer: 'viaje-1' }),
    ],
    [
      'a tip put in by someone unknown',
      (a) => (a.tip = { kind: 'percent', rate: 10, payer: 'nadie' }),
    ],
    [
      'an expense of zero',
      (a) => ((a.expenses as { amount: number }[])[0]!.amount = 0),
    ],
    [
      'an expense with cents of a unit',
      (a) => ((a.expenses as { amount: number }[])[0]!.amount = 10.5),
    ],
    [
      'an expense paid by someone unknown',
      (a) => ((a.expenses as { payer: string }[])[0]!.payer = 'nadie'),
    ],
    [
      'a repeated participant',
      (a) =>
        ((a.expenses as { participants: string[] }[])[0]!.participants = [
          'viaje-1',
          'viaje-1',
        ]),
    ],
    [
      'an example concept key',
      (a) => ((a.expenses as { conceptKey?: string }[])[0]!.conceptKey = 'x'),
    ],
    [
      'repeated expense ids',
      (a) =>
        (a.expenses = [
          (a.expenses as object[])[0],
          (a.expenses as object[])[0],
        ]),
    ],
    [
      'a payment to oneself',
      (a) =>
        (a.paid = {
          bill: [],
          expenses: [{ from: 'viaje-1', to: 'viaje-1', amount: 5 }],
        }),
    ],
    [
      'a negative payment',
      (a) =>
        (a.paid = {
          bill: [{ from: 'viaje-1', to: 'viaje-2', amount: -5 }],
          expenses: [],
        }),
    ],
  ])('discard accounts with %s', (_, change) => {
    expect(withAccounts(change)).toEqual({ kind: 'invalid' });
  });

  // Before CC-02 these were read: «Total: $90.071.992.547.409,91» for an
  // expense of 2^53 − 1 cents, and a change in 2099 that never expired.
  it.each<[string, (accounts: Record<string, unknown>) => void]>([
    [
      'an expense above the largest amount',
      (a) =>
        ((a.expenses as { amount: number }[])[0]!.amount =
          maxUnits * centsPerUnit + 1),
    ],
    [
      'a payment above every expense together',
      (a) =>
        (a.paid = {
          bill: [],
          expenses: [
            {
              from: 'viaje-4',
              to: 'viaje-1',
              amount: maxExpenses * maxUnits * centsPerUnit + 1,
            },
          ],
        }),
    ],
  ])('discard accounts with %s', (_, change) => {
    expect(withAccounts(change)).toEqual({ kind: 'invalid' });
  });

  it('take the largest amount of one expense', () => {
    expect(
      withAccounts(
        (a) =>
          ((a.expenses as { amount: number }[])[0]!.amount =
            maxUnits * centsPerUnit),
      ).kind,
    ).toBe('ok');
  });

  it('discard a last change in the future, beyond a clock a day ahead', () => {
    const day = 24 * 60 * 60 * 1000;
    expect(readStored(roundTrip(toStored(trip, now + day)), now).kind).toBe(
      'ok',
    );
    expect(readStored(roundTrip(toStored(trip, now + day + 1)), now)).toEqual({
      kind: 'invalid',
    });
  });

  it('clean names and concepts saved before the ficha v06', () => {
    const read = withAccounts((a) => {
      (a.people as { name: string }[])[0]!.name = '\u202eAna';
      (a.expenses as { concept: string }[])[0]!.concept = 'Jose\u0301';
    });
    if (read.kind !== 'ok') throw new Error(`read as ${read.kind}`);
    // Before CC-02 the override stayed in the name: «\u202eAna».
    expect(read.accounts.people[0]!.name).toBe('Ana');
    expect(read.accounts.expenses[0]!.concept).toBe('José');
    expect(
      withAccounts(
        (a) =>
          (a.people = [
            { id: 'p1', name: 'José' },
            { id: 'p2', name: 'Jose\u0301' },
          ]),
      ),
    ).toEqual({ kind: 'invalid' });
  });

  it('take people while nothing has an amount', () => {
    const started: Workspace = {
      ...emptyWorkspace,
      people: [
        { id: 'p1', name: 'Ana' },
        { id: 'p2', name: 'Beto' },
      ],
    };
    expect(readAccounts(roundTrip(started))).toEqual(started);
    expect(isBlank(started)).toBe(false);
    expect(isBlank(emptyWorkspace)).toBe(true);
    expect(isBlank({ ...emptyWorkspace, mode: 'expenses' })).toBe(true);
  });
});

describe('accounts saved with a currency (version 1, before the single $)', () => {
  /** Saved as version 1 did: the currency next to the rest. */
  const legacy = (
    currency: string | null,
    accounts: Workspace = trip,
  ): unknown =>
    roundTrip({
      version: 1,
      changedAt: now,
      accounts: { ...accounts, currency },
    });

  it('keep the amounts of a currency with cents', () => {
    for (const currency of ['MXN', 'PEN', 'USD', 'ARS', 'EUR']) {
      expect(readStored(legacy(currency), now)).toEqual({
        kind: 'ok',
        accounts: trip,
        changedAt: now,
      });
    }
  });

  it('turn whole pesos into cents', () => {
    for (const currency of ['COP', 'CLP']) {
      const read = readStored(legacy(currency), now);
      expect(read.kind).toBe('ok');
      if (read.kind !== 'ok') continue;
      expect(read.accounts.expenses.map((expense) => expense.amount)).toEqual(
        trip.expenses.map((expense) => expense.amount * 100),
      );
      expect(read.accounts.paid.expenses).toEqual([
        { from: 'viaje-4', to: 'viaje-1', amount: 5_000_000 },
      ]);
      // What was typed stays as typed.
      expect(read.accounts.bill).toEqual(trip.bill);
      expect(read.accounts.tip).toEqual(trip.tip);
    }
  });

  it('take people without a currency while nothing has an amount', () => {
    const started: Workspace = {
      ...emptyWorkspace,
      people: [
        { id: 'p1', name: 'Ana' },
        { id: 'p2', name: 'Beto' },
      ],
    };
    expect(readStored(legacy(null, started), now)).toEqual({
      kind: 'ok',
      accounts: started,
      changedAt: now,
    });
  });

  it.each([
    ['amounts without a currency', legacy(null)],
    ['an unknown currency', legacy('BTC')],
    ['a currency that is not text', legacy(1 as unknown as string)],
    [
      'no currency at all',
      roundTrip({ version: 1, changedAt: now, accounts: trip }),
    ],
  ])('discard %s', (_, value) => {
    expect(readStored(value, now)).toEqual({ kind: 'invalid' });
  });

  it('are saved again as version 2, without the currency', () => {
    const read = readStored(legacy('COP'), now);
    if (read.kind !== 'ok') throw new Error('not read');
    const saved = roundTrip(toStored(read.accounts, now)) as {
      version: number;
      accounts: Record<string, unknown>;
    };
    expect(saved.version).toBe(2);
    expect(saved.accounts).not.toHaveProperty('currency');
    expect(readStored(saved, now)).toEqual(read);
  });
});
