import { describe, expect, it } from 'vitest';
import {
  amount,
  formatAmount,
  ingredientFactor,
  multiply,
  servingsFactor,
} from '../domain/amount';
import {
  kitchenMeasureKind,
  parseIngredient,
  readRecipe,
  scaleIngredient,
} from '../domain/recipe';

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

  it.each([
    ['4 huevos', 'egg'],
    ['an egg', 'egg'],
    ['2 huevos camperos', 'egg'],
    ['2 huevos   pequeños', 'egg'],
    ['one free-range egg', 'egg'],
    ['1 cuchara de vainilla', 'spoon'],
    ['una cuchara de vainilla', 'spoon'],
    ['2 cucharitas de miel', 'spoon'],
    ['a teaspoon of oil', 'spoon'],
    ['1 barra de mantequilla', 'bar'],
    ['one stick of butter', 'bar'],
    ['3 rodajas de limón', 'bar'],
    ['a clove of garlic', 'bar'],
    ['un vaso de yogur de leche', 'yogurt'],
    ['1 tazón de harina', 'cup'],
    ['1 botella de agua', 'jar'],
    ['1 bolsa de harina', 'packet'],
    ['1 aguacate', 'piece'],
    ['100 g de mantequilla', null],
    ['2 egg whites', null],
    ['2 claras de huevo', null],
  ] as const)('uses the corresponding measurement for %s', (text, kind) => {
    const row = ingredient(text);
    expect(kitchenMeasureKind(row.unit, row.after.trim())).toBe(kind);
    if (/^(?:una?|an?|one) /.test(text)) {
      expect(row.quantities).toEqual([amount(1n)]);
      expect(row.after).toBe(text.slice(text.indexOf(' ')));
    }
  });

  it('keeps qualitative instructions and applies only declared package weights', () => {
    for (const raw of [
      'una pizca de sal',
      'un chorrito de aceite',
      'a pinch of salt',
    ]) {
      expect(parseIngredient(raw)).toEqual({ kind: 'unchanged', raw });
    }
    expect(ingredient('1 barra de mantequilla').packageContent).toBeUndefined();
    expect(
      ingredient('1 barra de 125 g de mantequilla').packageContent,
    ).toEqual({
      amount: amount(125n),
      unit: 'g',
    });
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

  it('reads package measures only when the contents per package are explicit', () => {
    expect(ingredient('1/2 bote de 400 g de salsa').packageContent).toEqual({
      amount: amount(400n),
      unit: 'g',
    });
    expect(
      ingredient('2 cans of broth (320 ml per can)').packageContent,
    ).toEqual({
      amount: amount(320n),
      unit: 'ml',
    });
    expect(
      ingredient('1 sachet of yeast (16 g per sachet)').packageContent,
    ).toEqual({
      amount: amount(16n),
      unit: 'g',
    });
    expect(
      ingredient('1 sobre de levadura (16 g por sobre)').packageContent,
    ).toEqual({
      amount: amount(16n),
      unit: 'g',
    });
    for (const text of [
      '1 bote de salsa',
      '1 bote de 1,500 g de salsa',
      '1 bote de salsa (16 g por sobre)',
      '1 sobre de 14 g de levadura (16 g por sobre)',
      '1 sobre de levadura (16 g por sobre) (18 g por sobre)',
    ]) {
      expect(ingredient(text).packageContent, text).toBeUndefined();
    }
    expect(parseIngredient('2 cans of tomatoes (480 g)').kind).toBe('review');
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

// Plan RM-03: failures found in the adversarial round of 2026-12-22.
describe('adversarial round fixes', () => {
  it('scales numbered ingredient lines and keeps numbered steps as notes', () => {
    // Before amendment v05 these lines were left «Tal cual», unscaled.
    expect(ingredient('1. 2 tazas de harina')).toMatchObject({
      before: '1. ',
      after: ' tazas de harina',
      quantities: [amount(2n)],
    });
    expect(ingredient('3) 100 g de azúcar')).toMatchObject({
      before: '3) ',
      unit: 'g',
      quantities: [amount(100n)],
    });
    expect(ingredient(' - 2. ½ taza de leche').before).toBe(' - 2. ');
    expect(parseIngredient('1. Mezcla 200 g de harina').kind).toBe('unchanged');
    expect(parseIngredient('2. 20 min de reposo').kind).toBe('unchanged');
    expect(parseIngredient('4. 180 °C')).toMatchObject({ kind: 'unchanged' });
    expect(parseIngredient('1. 2 huevos y 1 yema')).toMatchObject({
      kind: 'review',
      reason: 'multiple',
    });
  });

  it.each([
    'Para la masa: 200 g de harina',
    'For the dough: 2 cups flour',
    'Para decorar: ½ taza de azúcar',
  ])('asks to review the labelled line %s', (text) => {
    expect(parseIngredient(text)).toMatchObject({
      kind: 'review',
      reason: 'multiple',
    });
  });

  it.each(['Para la salsa', 'Para la salsa:', 'For the topping (optional)'])(
    'keeps the heading %s as written',
    (text) => {
      expect(parseIngredient(text).kind).toBe('unchanged');
    },
  );

  it.each([
    '180 ºC',
    '180º',
    '180°',
    '180 grados',
    '350 degrees',
    '350 F',
    '180 C',
  ])('keeps the temperature %s as a note', (text) => {
    // Before amendment v05, «180 ºC» became 360 ºC at ×2.
    expect(parseIngredient(text).kind).toBe('unchanged');
  });

  it('still reads short amounts next to a capital letter as ingredients', () => {
    expect(ingredient('2 Cebollas').quantities).toEqual([amount(2n)]);
    expect(ingredient('1 Cup flour').unit).toBe('Cup');
  });

  it.each([
    ['２ huevos', 'quantity'],
    ['٢ tazas de leche', 'quantity'],
    ['2 tazas de harina ٣', 'multiple'],
  ])('asks to review %s, written with other digits', (text, reason) => {
    expect(parseIngredient(text)).toMatchObject({ kind: 'review', reason });
  });
});
