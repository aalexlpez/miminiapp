import { describe, expect, it } from 'vitest';
import { evaluate } from '../domain/accounts';
import { editableAmount, formatMoney, parseAmount } from '../domain/money';
import { settle } from '../domain/settle';
import { rawBillTransfers, splitEven, type Transfer } from '../domain/split';
import { exampleWorkspace } from '../examples';

describe('amounts follow the chosen currency (D-C10)', () => {
  it.each([
    ['MXN', 'es', '1234.50', 123_450],
    ['MXN', 'en', '1234.50', 123_450],
    ['ARS', 'es', '1234,50', 123_450],
    ['ARS', 'en', '1234.50', 123_450],
    ['EUR', 'es', '0,5', 50],
    ['COP', 'es', '1200', 1200],
    ['CLP', 'en', '1200', 1200],
    ['MXN', 'es', '350+120', 47_000],
    ['MXN', 'es', ' 350 + 120.5 ', 47_050],
  ] as const)('%s in %s reads «%s»', (currency, locale, text, minor) => {
    expect(parseAmount(text, currency, locale)).toEqual({ ok: true, minor });
  });

  it.each([
    ['MXN', 'es', '1,200', 'separator'],
    ['ARS', 'es', '1.200', 'separator'],
    ['COP', 'es', '1.200', 'separator'],
    ['COP', 'es', '1200,5', 'decimals'],
    ['MXN', 'es', '12.345', 'decimals'],
    ['MXN', 'es', '1.2.3', 'separator'],
    ['MXN', 'es', '350+', 'number'],
    ['MXN', 'es', 'abc', 'number'],
    ['MXN', 'es', '.5', 'number'],
    ['MXN', 'es', '', 'empty'],
    ['MXN', 'es', '100000000.01', 'range'],
    ['MXN', 'es', '60000000+60000000', 'range'],
  ] as const)(
    '%s in %s rejects «%s» without guessing',
    (currency, locale, text, problem) => {
      expect(parseAmount(text, currency, locale)).toEqual({
        ok: false,
        problem,
      });
    },
  );

  it('accepts the largest amount of one entry', () => {
    expect(parseAmount('100000000', 'MXN', 'es')).toEqual({
      ok: true,
      minor: 10_000_000_000,
    });
  });

  it.each([
    ['MXN', 'es', 123_450, '1,234.50 MXN'],
    ['MXN', 'es', 120_000, '1,200 MXN'],
    ['PEN', 'es', 3334, '33.34 PEN'],
    ['ARS', 'es', 123_450, '1.234,50 ARS'],
    ['EUR', 'es', 123_405, '1.234,05 EUR'],
    ['ARS', 'en', 123_450, '1,234.50 ARS'],
    ['COP', 'es', 1_234_567, '1.234.567 COP'],
    ['CLP', 'en', 1234, '1,234 CLP'],
    ['USD', 'en', 5, '0.05 USD'],
  ] as const)('%s in %s writes %i as %s', (currency, locale, minor, text) => {
    expect(formatMoney(minor, currency, locale)).toBe(text);
  });

  it('writes an amount back without thousands marks', () => {
    expect(editableAmount(123_450, 'ARS', 'es')).toBe('1234,50');
    expect(editableAmount(240_000, 'MXN', 'es')).toBe('2400');
  });
});

describe('equal parts to the cent', () => {
  it('gives the leftover units in list order', () => {
    expect(splitEven(10_000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitEven(11_000, 3)).toEqual([3667, 3667, 3666]);
    expect(splitEven(5, 7)).toEqual([1, 1, 1, 1, 1, 0, 0]);
  });
});

/** Independent oracle: exhaustive search that settles the first open balance. */
function fewestPayments(balances: number[]): number {
  const values = balances.filter((value) => value !== 0);
  const search = (start: number): number => {
    while (start < values.length && values[start] === 0) start++;
    if (start === values.length) return 0;
    let best = Number.POSITIVE_INFINITY;
    for (let index = start + 1; index < values.length; index++) {
      if (values[index]! * values[start]! < 0) {
        values[index]! += values[start]!;
        best = Math.min(best, 1 + search(start + 1));
        values[index]! -= values[start]!;
      }
    }
    return best;
  };
  return search(0);
}

function applied(
  balances: Map<string, number>,
  transfers: readonly Transfer[],
) {
  const after = new Map(balances);
  for (const { from, to, amount } of transfers) {
    expect(amount).toBeGreaterThan(0);
    after.set(from, (after.get(from) ?? 0) + amount);
    after.set(to, (after.get(to) ?? 0) - amount);
  }
  return [...after.values()];
}

describe('the fewest payments', () => {
  it('settles the dinner with two payments', () => {
    const result = evaluate(exampleWorkspace('cena'), 'es');
    expect(result.kind).toBe('ready');
    if (result.kind !== 'ready') return;
    expect(result.total).toBe(120_000);
    expect(result.perPerson).toBe(20_000);
    expect(result.settlement.transfers).toEqual([
      { from: 'cena-6', to: 'cena-1', amount: 20_000 },
      { from: 'cena-5', to: 'cena-2', amount: 10_000 },
    ]);
  });

  it('takes the trip from nine payments to three', () => {
    const result = evaluate(exampleWorkspace('viaje'), 'es');
    expect(result.kind).toBe('ready');
    if (result.kind !== 'ready') return;
    expect(result.total).toBe(440_000);
    expect(result.raw).toHaveLength(9);
    expect(result.settlement.transfers).toEqual([
      { from: 'viaje-4', to: 'viaje-1', amount: 110_000 },
      { from: 'viaje-3', to: 'viaje-1', amount: 20_000 },
      { from: 'viaje-3', to: 'viaje-2', amount: 10_000 },
    ]);
  });

  it('matches an exhaustive search and leaves everyone at zero', () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed / 2_147_483_648;
    };
    for (let round = 0; round < 300; round++) {
      const size = 2 + Math.floor(random() * 7);
      const values = Array.from(
        { length: size - 1 },
        () => Math.round((random() - 0.5) * 8) * 25,
      );
      values.push(-values.reduce((sum, value) => sum + value, 0));
      const balances = new Map(
        values.map((value, index) => [`p${index}`, value]),
      );
      const { transfers } = settle(balances);
      expect(transfers).toHaveLength(fewestPayments(values));
      expect(applied(balances, transfers).every((value) => value === 0)).toBe(
        true,
      );
      expect(settle(balances)).toEqual(settle(balances));
    }
  });

  it('settles fifteen people with the largest amounts', () => {
    const balances = new Map<string, number>();
    for (let index = 0; index < 14; index++) {
      balances.set(
        `p${index}`,
        (index % 2 === 0 ? 1 : -1) * (10_000_000_000 - index),
      );
    }
    const rest = -[...balances.values()].reduce((sum, value) => sum + value, 0);
    balances.set('p14', rest);
    const { transfers } = settle(balances);
    expect(applied(balances, transfers).every((value) => value === 0)).toBe(
      true,
    );
  });
});

describe('payments before simplifying', () => {
  it('keep every part exact when products pass 2^53', () => {
    const people = ['a', 'b', 'c'];
    const put = new Map([
      ['a', 10_000_000_000],
      ['b', 9_999_999_999],
      ['c', 1],
    ]);
    const transfers = rawBillTransfers(people, put);
    const received = new Map<string, number>();
    const sent = new Map<string, number>();
    for (const { from, to, amount } of transfers) {
      sent.set(from, (sent.get(from) ?? 0) + amount);
      received.set(to, (received.get(to) ?? 0) + amount);
    }
    // Everyone ends with their share: what they put, minus what others paid
    // them back, plus what they paid others.
    const shares = splitEven(20_000_000_000, 3);
    people.forEach((id, index) => {
      expect(
        (put.get(id) ?? 0) - (received.get(id) ?? 0) + (sent.get(id) ?? 0),
      ).toBe(shares[index]);
    });
  });
});
