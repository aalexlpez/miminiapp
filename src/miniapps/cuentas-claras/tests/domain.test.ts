import { describe, expect, it } from 'vitest';
import {
  cleanName,
  evaluate,
  inLanguage,
  nameProblem,
} from '../domain/accounts';
import {
  amountIn,
  editableAmount,
  formatMoney,
  legacySum,
  parseAmount,
  typedAmount,
} from '../domain/money';
import { settle } from '../domain/settle';
import { rawBillTransfers, splitEven, type Transfer } from '../domain/split';
import { exampleWorkspace } from '../examples';
import { labels as en } from '../i18n/en';
import { labels as es } from '../i18n/es';
import { summaryText } from '../summary';

describe('amounts in $, written as the language writes them (D-C10)', () => {
  it.each([
    ['es', '1234,50', 123_450],
    ['en', '1234.50', 123_450],
    ['es', '0,5', 50],
    ['en', '0.05', 5],
    ['es', '1200', 120_000],
    ['en', '1200', 120_000],
    ['es', ' 120,5 ', 12_050],
    ['en', '5.', 500],
    ['es', '12,', 1_200],
  ] as const)('in %s reads «%s»', (locale, text, minor) => {
    expect(parseAmount(text, locale)).toEqual({ ok: true, minor });
  });

  it.each([
    ['es', '1.200', 'separator'],
    ['es', '1234.50', 'separator'],
    ['en', '1,200', 'separator'],
    ['en', '1234,50', 'separator'],
    ['es', '1,2,3', 'separator'],
    ['es', '12,345', 'decimals'],
    ['en', '0.125', 'decimals'],
    ['es', '350+120', 'number'],
    ['es', '350+', 'number'],
    ['es', 'abc', 'number'],
    ['es', '$350', 'number'],
    ['es', ',5', 'number'],
    ['es', '', 'empty'],
    ['es', '100000000,01', 'range'],
    ['en', '1000000000', 'range'],
  ] as const)(
    'in %s rejects «%s» without guessing',
    (locale, text, problem) => {
      expect(parseAmount(text, locale)).toEqual({ ok: false, problem });
    },
  );

  it('accepts the largest amount of one entry', () => {
    expect(parseAmount('100000000', 'es')).toEqual({
      ok: true,
      minor: 10_000_000_000,
    });
  });

  it.each([
    ['es', 123_450, '$1.234,50'],
    ['en', 123_450, '$1,234.50'],
    ['es', 120_000, '$1.200'],
    ['en', 120_000, '$1,200'],
    ['es', 3334, '$33,34'],
    ['es', 123_405, '$1.234,05'],
    ['en', 5, '$0.05'],
    ['es', 0, '$0'],
    ['es', -500, '-$5'],
    ['es', 123_456_789, '$1.234.567,89'],
  ] as const)('in %s writes %i as %s', (locale, minor, text) => {
    expect(formatMoney(minor, locale)).toBe(text);
  });

  it('writes an amount back without thousands marks', () => {
    expect(editableAmount(123_450, 'es')).toBe('1234,50');
    expect(editableAmount(123_450, 'en')).toBe('1234.50');
    expect(editableAmount(240_000, 'es')).toBe('2400');
  });

  it('reads back what it writes for editing', () => {
    for (const minor of [1, 50, 99, 100, 123_450, 10_000_000_000]) {
      for (const locale of ['es', 'en'] as const) {
        expect(parseAmount(editableAmount(minor, locale), locale)).toEqual({
          ok: true,
          minor,
        });
      }
    }
  });
});

describe('an amount field keeps only numbers and cents (ficha v05)', () => {
  it.each([
    ['es', '122', '122'],
    ['es', '122+', '122'],
    ['es', 'abc12x3', '123'],
    ['es', '$ 1 200', '1200'],
    ['es', '-5', '5'],
    ['es', '12,5', '12,5'],
    ['es', '12.5', '12,5'],
    ['en', '12,5', '12.5'],
    ['es', '12,', '12,'],
    ['es', ',5', '0,5'],
    ['es', '1.200', '1200'],
    ['en', '1,200', '1200'],
    ['es', '1.234,50', '1234,50'],
    ['en', '1,234.50', '1234.50'],
    ['es', '12,505', '12505'],
    ['es', '1,2,3', '12,3'],
    ['es', '1234567890', '123456789'],
    ['es', '', ''],
  ] as const)('in %s, «%s» keeps «%s»', (locale, typed, kept) => {
    expect(typedAmount(typed, locale)).toBe(kept);
  });

  it('keeps nothing the reading would reject, except the range', () => {
    for (const typed of ['12,5', '1.200', 'x', '9,99', '0,', '1,234.5']) {
      for (const locale of ['es', 'en'] as const) {
        const kept = typedAmount(typed, locale);
        if (kept === '') continue;
        expect(parseAmount(kept, locale).ok).toBe(true);
      }
    }
  });

  it.each([
    ['350+120', '470'],
    [' 350 + 120 ', '470'],
    ['12,5+3', '15,50'],
    ['12.25+0.5', '12.75'],
    ['350', '350'],
    ['1,5+2.5', '1,5+2.5'],
    ['350+', '350+'],
    ['abc', 'abc'],
  ])('a sum saved before, «%s», becomes «%s»', (saved, read) => {
    expect(legacySum(saved)).toBe(read);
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

describe('summary for the group chat', () => {
  const trip = exampleWorkspace('viaje');
  const result = evaluate(trip, 'es');
  if (result.kind !== 'ready') throw new Error('the trip is ready');
  const listed = trip.expenses.map((expense, index) => ({
    payer: expense.payer,
    amount: expense.amount,
    // The third one has no concept: it is listed without one (D-C11).
    concept: index === 0 ? 'cabaña' : index === 1 ? ' gasolina ' : '',
  }));

  it('lists each expense with who paid, how much and what for (D-C11)', () => {
    const text = summaryText(result, trip.people, es, 'es', listed);
    expect(text).toContain(
      [
        'Total: $4.400 ($1.100 por persona)',
        '',
        'Gastos:',
        '- Ana pagó $2.400 · cabaña',
        '- Luis pagó $1.200 · gasolina',
        '- Marta pagó $800',
        '',
        'Pagos:',
      ].join('\n'),
    );
    expect(summaryText(result, trip.people, en, 'en', listed)).toContain(
      [
        'Expenses:',
        '- Ana paid $2,400 · cabaña',
        '- Luis paid $1,200 · gasolina',
        '- Marta paid $800',
      ].join('\n'),
    );
  });

  it('writes no expense list when there is none, as in one bill', () => {
    const text = summaryText(result, trip.people, es, 'es');
    expect(text).not.toContain('Gastos:');
    expect(text.split('\n').slice(0, 3)).toEqual([
      'Cuentas claras',
      'Total: $4.400 ($1.100 por persona)',
      '',
    ]);
  });
});

describe('names that look alike count as the same (CC-02, ficha v06)', () => {
  const people = [
    { id: 'p1', name: 'José' },
    { id: 'p2', name: 'Ana' },
  ];

  it('drops characters that turn the text around or cannot be seen', () => {
    // Before CC-02 the right-to-left override stayed: «‮otoB».
    expect(cleanName('\u202eotoB')).toBe('otoB');
    expect(cleanName('\u2066Ana\u2069 \u200bLópez\u200e')).toBe('Ana López');
    expect(cleanName('Ana\u0000\u00ad')).toBe('Ana');
  });

  it('keeps the joiners that build an emoji', () => {
    expect(cleanName('Fer 👩‍💻')).toBe('Fer 👩‍💻');
  });

  it('writes accents in one way', () => {
    // «e» and a combining accent: before CC-02, a second José was accepted.
    expect(cleanName('Jose\u0301')).toBe('José');
    expect(nameProblem(people, cleanName('Jose\u0301'))).toBe('repeated');
    expect(nameProblem(people, cleanName('Ana\u200b'))).toBe('repeated');
    expect(nameProblem(people, cleanName('Ana\u200d'))).toBe('repeated');
  });
});

describe('saved amounts in the other language (CC-02, ficha v06)', () => {
  it('take the decimal mark of the language when it cannot be a separator', () => {
    expect(amountIn('1234,50', 'en')).toBe('1234.50');
    expect(amountIn('1234.50', 'es')).toBe('1234,50');
    expect(amountIn('0,5', 'en')).toBe('0.5');
    expect(amountIn('12,', 'en')).toBe('12.');
    expect(amountIn('12,50', 'es')).toBe('12,50');
  });

  it('leave anything else to the strict reading', () => {
    for (const text of ['1.234,5', '1,234', '12.345', '1234', ',5', 'x'])
      expect(amountIn(text, 'en')).toBe(text);
  });

  it('turn the bill and a fixed tip, and nothing else', () => {
    const dinner = exampleWorkspace('cena');
    const written = {
      ...dinner,
      bill: { 'cena-1': '1234,50', 'cena-2': '1.234,5' },
      tip: { kind: 'fixed' as const, amount: '15,5', payer: 'cena-1' },
    };
    expect(inLanguage(written, 'en')).toEqual({
      ...written,
      bill: { 'cena-1': '1234.50', 'cena-2': '1.234,5' },
      tip: { kind: 'fixed', amount: '15.5', payer: 'cena-1' },
    });
    expect(evaluate(inLanguage(written, 'en'), 'en').kind).toBe('invalid');
  });
});
