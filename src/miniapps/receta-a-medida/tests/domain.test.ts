import { describe, expect, it } from 'vitest';
import {
  amount,
  formatAmount,
  ingredientFactor,
  multiply,
  servingsFactor,
} from '../domain/amount';
import { parseIngredient, readRecipe, scaleIngredient } from '../domain/recipe';

function ingredient(text: string) {
  const line = parseIngredient(text);
  if (line.kind !== 'amount') throw new Error('Expected ingredient: ' + text);
  return line;
}

describe('recipe resizer domain', () => {
  it.each([
    ['200g sugar', 200n, 1n],
    ['1,5 l de leche', 3n, 2n],
    ['1.5 l milk', 3n, 2n],
    ['0,125 g de sal', 1n, 8n],
    ['1/2 cdta de sal', 1n, 2n],
    ['½ cup oil', 1n, 2n],
    ['1 1/2 cups flour', 3n, 2n],
    ['1½ vasos de leche', 3n, 2n],
  ] as const)('reads %s', (text, top, bottom) => {
    expect(ingredient(text).quantities).toEqual([amount(top, bottom)]);
  });

  it.each(['1,500 g de harina', '1.500 g de harina', '1 500 g de harina'])(
    'flags %s',
    (raw) => {
      expect(parseIngredient(raw)).toEqual({
        kind: 'review',
        raw,
        reason: 'separator',
      });
    },
  );

  it.each([
    '2 huevos y 1 yema',
    'harina 200 g',
    '1/0 l de leche',
    '0 huevos',
    '-2 huevos',
    '50 g',
    '3–2 huevos',
  ])('preserves invalid %s', (raw) => {
    expect(parseIngredient(raw)).toMatchObject({ kind: 'review', raw });
  });

  it.each(['2–3 limones', '2 a 3 tomates', '2 to 3 eggs'])(
    'scales both ends of %s',
    (text) => {
      expect(scaleIngredient(ingredient(text), amount(2n)).quantities).toEqual([
        amount(4n),
        amount(6n),
      ]);
    },
  );

  it('keeps qualifiers, notes and preparation literal', () => {
    expect(ingredient(' • 2 latas de 400 g de tomate')).toMatchObject({
      before: ' • ',
      after: ' latas de 400 g de tomate',
    });
    expect(ingredient('100 g de chocolate (70 % cacao)').after).toBe(
      ' g de chocolate (70 % cacao)',
    );
    expect(
      ingredient('1 sobre de levadura química (16 g por sobre)').quantities,
    ).toEqual([amount(1n)]);
    expect(
      readRecipe(
        'Para la salsa\n180 °C\n20 min\nsal al gusto\nPreparación:\n2 huevos',
      ).lines.map((line) => line.kind),
    ).toEqual([
      'unchanged',
      'unchanged',
      'unchanged',
      'unchanged',
      'preparation',
      'preparation',
    ]);
  });

  it('rejects over-limit input and counts Unicode code points', () => {
    expect(readRecipe('🍋'.repeat(4000)).error).toBeUndefined();
    expect(readRecipe('🍋'.repeat(4001)).error).toBe('characters');
    expect(readRecipe('1 egg\n'.repeat(61)).error).toBe('lines');
  });

  it('reproduces both demos with exact factors', () => {
    const eggs = ingredientFactor(amount(3n), amount(2n))!;
    expect(eggs).toEqual(amount(2n, 3n));
    expect(
      scaleIngredient(ingredient('1 vaso de yogur de aceite'), eggs).quantities,
    ).toEqual([amount(2n, 3n)]);
    expect(
      formatAmount(multiply(eggs, amount(8n)), 'es', 'yield'),
    ).toMatchObject({ text: '5,3', approximate: true });
    const pancakes = servingsFactor(4, 11)!;
    expect(pancakes).toEqual(amount(11n, 4n));
    expect(
      formatAmount(
        scaleIngredient(ingredient('1¼ cups milk'), pancakes).quantities[0],
        'en',
      ).text,
    ).toBe('3 7/16');
    expect(servingsFactor(12, 1)).toEqual(amount(1n, 12n));
    expect(servingsFactor(null, null)).toEqual(amount(1n));
    expect(servingsFactor(0, 1)).toBeNull();
    expect(ingredientFactor(amount(3n), amount(0n))).toBeNull();
  });

  it('rounds graduated values only within tolerance and preserves tiny amounts', () => {
    expect(formatAmount(amount(1n, 3n), 'es', 'graduated')).toEqual({
      text: '0,33',
      approximate: true,
      exact: '⅓',
    });
    expect(formatAmount(amount(1n, 1000n), 'en', 'graduated')).toEqual({
      text: '1/1000',
      approximate: false,
      exact: '1/1000',
    });
  });
});
