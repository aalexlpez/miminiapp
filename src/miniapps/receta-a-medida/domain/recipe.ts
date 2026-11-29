import {
  ambiguousSeparator,
  amountPattern,
  compare,
  multiply,
  readAmount,
  type Amount,
} from './amount';

export type Ingredient = {
  kind: 'amount';
  raw: string;
  before: string;
  after: string;
  unit: string | null;
  quantities: [Amount] | [Amount, Amount];
};

export type RecipeLine =
  | Ingredient
  | {
      kind: 'unchanged' | 'review' | 'preparation';
      raw: string;
      reason?: 'separator' | 'multiple' | 'quantity';
    };

const unit =
  /^(vasos? de yogur|fl oz|kg|mg|g|ml|cl|dl|l|oz|lbs?|cdtas?\.?|cdas?\.?|tsp|tbsp|cups?)(?=\s|$)/i;
const range = new RegExp(
  String.raw`^(${amountPattern})(?:[ \t]*(?:[-–—]|\ba\b|\bto\b)[ \t]*(${amountPattern}))?`,
  'i',
);
const preparation = /^(?:preparación|instrucciones|method|directions)\s*:?$/i;
const note =
  /^(?:(?:para|for)\s+\p{L}|\d+\s*(?:°\s*[cf]|min(?:utos?|utes?)?\b|horas?\b|hours?\b)|\d+[.)]\s+)/iu;

export function parseIngredient(raw: string): RecipeLine {
  const text = raw.trimStart();
  const content = text.replace(/^(?:[-*•]\s+|•)/, '').trimStart();
  if (note.test(content)) return { kind: 'unchanged', raw };
  if (
    /^[1-9]\d{0,2}(?:[ \u00a0\u202f]+\d{3}(?!\d|\s*[/⁄])|[.,]\d{3}(?=[.,]))/.test(
      content,
    )
  ) {
    return { kind: 'review', raw, reason: 'separator' };
  }

  const match = range.exec(content);
  if (!match) {
    return /[\d¼-¾⅐-⅞]/u.test(content)
      ? { kind: 'review', raw, reason: 'quantity' }
      : { kind: 'unchanged', raw };
  }

  const [, first, last] = match;
  if (
    ambiguousSeparator.test(first) ||
    (last && ambiguousSeparator.test(last))
  ) {
    return { kind: 'review', raw, reason: 'separator' };
  }
  const start = readAmount(first);
  const end = last ? readAmount(last) : null;
  const after = content.slice(match[0].length);
  const suffix = after.trimStart();
  const measure = unit.exec(suffix)?.[0] ?? null;
  const name = measure ? suffix.slice(measure.length).trimStart() : suffix;
  if (
    !start?.top ||
    (last && (!end?.top || compare(end, start) <= 0n)) ||
    (!/^\s/.test(after) && !measure) ||
    !/^\p{L}/u.test(name)
  ) {
    return { kind: 'review', raw, reason: 'quantity' };
  }

  const qualifiers = name
    .replace(
      /^((?:latas?|sobres?|botes?|cans?|packets?)\s+(?:de|of)\s+)\d+(?:[.,]\d+)?\s*(?:kg|mg|g|ml|l|oz)\b/i,
      '$1',
    )
    .replace(/\b\d+(?:[.,]\d+)?\s*%/g, '')
    .replace(
      /\(\d+(?:[.,]\d+)?\s*(?:kg|mg|g|ml|l|oz)\s*(?:por sobre|per packet)\)/gi,
      '',
    );
  if (/[\d¼-¾⅐-⅞]/u.test(qualifiers))
    return { kind: 'review', raw, reason: 'multiple' };
  return {
    kind: 'amount',
    raw,
    before: raw.slice(0, raw.length - content.length),
    after,
    unit: measure,
    quantities: end ? [start, end] : [start],
  };
}

export function readRecipe(text: string): {
  lines: RecipeLine[];
  error?: 'characters' | 'lines';
} {
  if (Array.from(text).length > 4000) return { lines: [], error: 'characters' };
  const input = text.split(/\r\n?|\n/).filter((line) => line.trim());
  if (input.length > 60) return { lines: [], error: 'lines' };
  let inPreparation = false;
  return {
    lines: input.map((raw) => {
      inPreparation ||= preparation.test(
        raw.trim().replace(/^(?:[-*•]\s+|•)/, ''),
      );
      return inPreparation
        ? { kind: 'preparation', raw }
        : parseIngredient(raw);
    }),
  };
}

export function scaleIngredient(line: Ingredient, factor: Amount): Ingredient {
  const [start, end] = line.quantities;
  const first = multiply(start, factor);
  return {
    ...line,
    quantities: end ? [first, multiply(end, factor)] : [first],
  };
}

export function findReference(lines: RecipeLine[], raw: string) {
  const matches = lines.filter(
    (row): row is Ingredient =>
      row.kind === 'amount' && row.quantities.length === 1 && row.raw === raw,
  );
  return matches.length === 1 ? matches[0] : null;
}
