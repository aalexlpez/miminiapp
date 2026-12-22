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
  packageContent?: { amount: Amount; unit: 'g' | 'ml' };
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
  /^(?:(?:para|for)\s+\p{L}|\d+\s*(?:[°º]\s*[cf]?|grados?\b|degrees?\b|min(?:utos?|utes?)?\b|horas?\b|hours?\b)|\d+[.)]\s+)/iu;
// «350 F» or «180 C»: a capital letter alone after an oven temperature.
const bareTemperature = /^\d{2,3}\s*[CF](?!\p{L})/u;
// «1. 2 tazas»: a list number before an amount works like a bullet (v05).
const listNumber = /^\d{1,2}[.)]\s+(?=[\d¼-¾⅐-⅞])/;
// «Para la masa: 200 g…»: a label and an amount that belong on two lines.
const labelledAmount = /^(?:para|for)\s+\p{L}[^:]*:\s*[\p{Nd}¼-¾⅐-⅞]/iu;
// Any decimal digit, from any script, or a fraction glyph.
const anyDigit = /[\p{Nd}¼-¾⅐-⅞]/u;
const packageNames = {
  jar: 'botes?|tarros?|frascos?|botellas?|jars?|bottles?',
  can: 'latas?|cans?|tins?',
  packet: 'sobres?|bolsas?|packets?|sachets?|bags?',
  bar: 'barras?|tabletas?|pastillas?|bloques?|bars?|sticks?|blocks?',
};
export type MeasureKind =
  | keyof typeof packageNames
  | 'yogurt'
  | 'cup'
  | 'spoon'
  | 'egg'
  | 'onion'
  | 'piece';
const packages = Object.values(packageNames).join('|');
const packagePatterns = Object.entries(packageNames).map(
  ([kind, names]) =>
    [
      kind as keyof typeof packageNames,
      new RegExp(`^(?:${names})\\b`, 'i'),
    ] as const,
);
const packageQuantity = String.raw`(\d+(?:[.,]\d+)?)\s*(kg|mg|g|ml|l|oz)\b`;
const inlinePackage = new RegExp(
  String.raw`^(${packages})\s+(?:de|of)\s+${packageQuantity}`,
  'i',
);
const perPackage = new RegExp(
  String.raw`\(${packageQuantity}\s+(?:por|per)\s+(${packages})\)`,
  'i',
);

function packageKind(name: string) {
  return packagePatterns.find(([, pattern]) => pattern.test(name))?.[0] ?? null;
}

export function kitchenMeasureKind(
  unit: string | null,
  name: string,
): MeasureKind | null {
  const measure = (unit ?? name)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ');
  if (/^(?:vasos? de yogur|yogh?urt (?:cup|pot)s?)\b/i.test(measure))
    return 'yogurt';
  if (/^(?:(?:taza|vaso|cup|bowl)s?|(?:tazon|glass)(?:es)?)\b/i.test(measure))
    return 'cup';
  if (
    /^(?:cuchar(?:a|ada|adita|ita|illa)s?|cucharon(?:es)?|(?:cda|cdta|cdita)s?|tb?sp|(?:(?:table|tea)?spoon|ladle)s?)\b/i.test(
      measure,
    )
  )
    return 'spoon';
  if (unit) return null;
  if (
    /^(?:huevos?(?: (?:de (?:gallina|codorniz)|(?:campero|campesino|grande|mediano|pequeno)s?|[sml]|xl))?|(?:(?:whole|large|medium|small|free[- ]range) )*eggs?)$/i.test(
      measure,
    )
  )
    return 'egg';
  if (
    /^(?:cebollas?(?: (?:blanca|roja|morada|dulce|pequena|mediana|grande)s?)?|(?:(?:white|red|yellow|sweet|small|medium|large) )?onions?)$/i.test(
      measure,
    )
  )
    return 'onion';
  if (
    /^(?:(?:rebanada|rodaja|loncha|diente|gajo|trozo|pieza|slice|clove|wedge|chunk|piece|unit|portion)s?|(?:unidad|porcion)(?:es)?)\b/i.test(
      measure,
    )
  )
    return 'bar';
  if (
    /^(?:(?:manzana|pera|tomate|naranja|lima|papa|patata|zanahoria|pepino|pimiento|platano|aguacate|berenjena|fresa|apple|pear|orange|lemon|lime|carrot|cucumber|pepper|banana|avocado|aubergine|eggplant)s?|(?:limon|tomato|potato)(?:es)?|mango(?:e?s)?|strawberr(?:y|ies))$/i.test(
      measure,
    )
  )
    return 'piece';
  return packageKind(measure);
}

export function parseIngredient(raw: string): RecipeLine {
  const text = raw.trimStart();
  const bulleted = text.replace(/^(?:[-*•]\s+|•)/, '').trimStart();
  const content = bulleted.replace(listNumber, '');
  if (labelledAmount.test(content))
    return { kind: 'review', raw, reason: 'multiple' };
  if (note.test(content) || bareTemperature.test(content))
    return { kind: 'unchanged', raw };
  if (
    /^[1-9]\d{0,2}(?:[ \u00a0\u202f]+\d{3}(?!\d|\s*[/⁄])|[.,]\d{3}(?=[.,]))/.test(
      content,
    )
  ) {
    return { kind: 'review', raw, reason: 'separator' };
  }

  const match = range.exec(content);
  const word = !match && /^(?:una?|an?|one)(?=\s)/i.exec(content)?.[0];
  if (
    !match &&
    (!word || !kitchenMeasureKind(null, content.slice(word.length).trimStart()))
  ) {
    return anyDigit.test(content)
      ? { kind: 'review', raw, reason: 'quantity' }
      : { kind: 'unchanged', raw };
  }

  const [prefix, first, last] = match ?? [word || '', '1'];
  if (
    ambiguousSeparator.test(first) ||
    (last && ambiguousSeparator.test(last))
  ) {
    return { kind: 'review', raw, reason: 'separator' };
  }
  const start = readAmount(first);
  const end = last ? readAmount(last) : null;
  const after = content.slice(prefix.length);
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

  const inline = inlinePackage.exec(name);
  const per = perPackage.exec(name);
  const samePackage = !!per && packageKind(name) === packageKind(per[3]);
  let qualifiers = name
    .replace(inlinePackage, '$1')
    .replace(/\b\d+(?:[.,]\d+)?\s*%/g, '');
  if (samePackage) qualifiers = qualifiers.replace(perPackage, '');
  // Keep recognizing the original packet note even on other kinds of line.
  qualifiers = qualifiers.replace(
    /\(\d+(?:[.,]\d+)?\s*(?:kg|mg|g|ml|l|oz)\s*(?:por sobre|per packet)\)/gi,
    '',
  );
  if (anyDigit.test(qualifiers))
    return { kind: 'review', raw, reason: 'multiple' };
  const declared = !per
    ? inline?.slice(2)
    : !inline &&
        samePackage &&
        !perPackage.test(name.slice(per.index + per[0].length))
      ? per.slice(1, 3)
      : undefined;
  const contentUnit = declared?.[1].toLowerCase();
  const contentAmount = declared && readAmount(declared[0]);
  return {
    kind: 'amount',
    raw,
    before: raw.slice(0, raw.length - content.length),
    after,
    unit: measure,
    quantities: end ? [start, end] : [start],
    ...(!measure &&
    (contentUnit === 'g' || contentUnit === 'ml') &&
    contentAmount?.top
      ? { packageContent: { amount: contentAmount, unit: contentUnit } }
      : {}),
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
