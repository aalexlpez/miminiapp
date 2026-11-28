export type Amount = { top: bigint; bottom: bigint };

export function amount(top: bigint, bottom = 1n): Amount {
  if (bottom <= 0n || top < 0n) throw new RangeError('Invalid amount');
  let a = top;
  let b = bottom;
  while (b !== 0n) [a, b] = [b, a % b];
  return { top: top / a, bottom: bottom / a };
}

export function multiply(a: Amount, b: Amount): Amount {
  return amount(a.top * b.top, a.bottom * b.bottom);
}

export function compare(a: Amount, b: Amount): bigint {
  return a.top * b.bottom - b.top * a.bottom;
}

export const one = amount(1n);

export const glyphs = {
  '¼': [1n, 4n],
  '½': [1n, 2n],
  '¾': [3n, 4n],
  '⅓': [1n, 3n],
  '⅔': [2n, 3n],
  '⅕': [1n, 5n],
  '⅖': [2n, 5n],
  '⅗': [3n, 5n],
  '⅘': [4n, 5n],
  '⅙': [1n, 6n],
  '⅚': [5n, 6n],
  '⅛': [1n, 8n],
  '⅜': [3n, 8n],
  '⅝': [5n, 8n],
  '⅞': [7n, 8n],
} as const;

const glyphPattern = Object.keys(glyphs).join('');
export const amountPattern = String.raw`(?:\d+(?:[ \t]+\d+)?[ \t]*[/⁄][ \t]*\d+|\d*[ \t]*[${glyphPattern}]|\d+(?:[.,]\d+)?)`;
export const ambiguousSeparator = /^[1-9]\d{0,2}[.,]\d{3}$/;

export function readAmount(input: string): Amount | null {
  const value = input.trim();
  if (value.length > 4000 || ambiguousSeparator.test(value)) return null;
  const mixed = /^(?:(\d+)[ \t]+)?(\d+)[ \t]*[/⁄][ \t]*(\d+)$/.exec(value);
  if (mixed) {
    const [, whole = '0', top, bottom] = mixed;
    const denominator = BigInt(bottom);
    if (!denominator || (mixed[1] && BigInt(top) >= denominator)) return null;
    return amount(BigInt(whole) * denominator + BigInt(top), denominator);
  }
  const unicode = new RegExp(String.raw`^(\d*)[ \t]*([${glyphPattern}])$`).exec(
    value,
  );
  if (unicode) {
    const [top, bottom] = glyphs[unicode[2] as keyof typeof glyphs];
    return amount(BigInt(unicode[1] || '0') * bottom + top, bottom);
  }
  const decimal = /^(\d+)(?:[.,](\d+))?$/.exec(value);
  if (!decimal) return null;
  const [, whole, digits = ''] = decimal;
  return amount(BigInt(whole + digits), 10n ** BigInt(digits.length));
}

export function servingsFactor(
  original: number | null,
  target: number | null,
): Amount | null {
  const valid = (n: number | null) =>
    n === null || (Number.isInteger(n) && n >= 1 && n <= 99);
  if (!valid(original) || !valid(target)) return null;
  return original === null
    ? one
    : amount(BigInt(target ?? original), BigInt(original));
}

export function ingredientFactor(
  original: Amount,
  available: Amount,
): Amount | null {
  if (!original.top || !available.top) return null;
  return amount(
    available.top * original.bottom,
    available.bottom * original.top,
  );
}

function fraction(value: Amount): string {
  const whole = value.top / value.bottom;
  const rest = value.top % value.bottom;
  if (!rest) return String(whole);
  const glyph = Object.entries(glyphs).find(
    ([, [a, b]]) => a === rest && b === value.bottom,
  )?.[0];
  const suffix = glyph ?? rest + '/' + value.bottom;
  return whole ? String(whole) + (glyph ? '' : ' ') + suffix : suffix;
}

function decimal(value: Amount, digits: number, separator: string): string {
  const scale = 10n ** BigInt(digits);
  const scaled = (2n * value.top * scale + value.bottom) / (2n * value.bottom);
  const tail = (scaled % scale)
    .toString()
    .padStart(digits, '0')
    .replace(/0+$/, '');
  return String(scaled / scale) + (tail ? separator + tail : '');
}

export function formatAmount(
  value: Amount,
  locale: 'es' | 'en',
  mode: 'exact' | 'graduated' | 'yield' = 'exact',
) {
  const separator = locale === 'es' ? ',' : '.';
  const exact = fraction(value);
  const digits = mode === 'yield' ? 1 : 2;
  const scale = 10n ** BigInt(digits);
  const scaled = (2n * value.top * scale + value.bottom) / (2n * value.bottom);
  const rendered = decimal(value, digits, separator);
  const delta = scaled * value.bottom - value.top * scale;
  if (mode === 'yield' && value.bottom !== 1n) {
    return { text: scaled ? rendered : exact, approximate: true, exact };
  }
  if (!delta && (mode !== 'exact' || value.bottom === 1n)) {
    return { text: rendered, approximate: false, exact };
  }
  if (
    mode === 'graduated' &&
    scaled &&
    50n * (delta < 0n ? -delta : delta) <= value.top * scale
  ) {
    return { text: rendered, approximate: true, exact };
  }
  return { text: exact, approximate: false, exact };
}
