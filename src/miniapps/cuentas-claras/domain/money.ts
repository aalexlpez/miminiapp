/**
 * Amounts in Cuentas claras (ficha v02, D-C3 and D-C10). Amounts live as whole
 * minor units (cents, or units for COP and CLP). In Spanish, digits follow the
 * chosen currency; in English, always the English format. Reading is strict:
 * a separator that does not belong to the format is an error, never a guess.
 */

export const currencies = [
  'MXN',
  'COP',
  'ARS',
  'CLP',
  'PEN',
  'USD',
  'EUR',
] as const;
export type Currency = (typeof currencies)[number];
export type AmountLocale = 'es' | 'en';

type Mark = '.' | ',';

interface CurrencyRule {
  readonly decimals: 0 | 2;
  /** Decimal mark in Spanish; the other mark groups thousands. */
  readonly esDecimal: Mark;
}

const rules: Readonly<Record<Currency, CurrencyRule>> = {
  MXN: { decimals: 2, esDecimal: '.' },
  PEN: { decimals: 2, esDecimal: '.' },
  USD: { decimals: 2, esDecimal: '.' },
  ARS: { decimals: 2, esDecimal: ',' },
  EUR: { decimals: 2, esDecimal: ',' },
  COP: { decimals: 0, esDecimal: ',' },
  CLP: { decimals: 0, esDecimal: ',' },
};

/** Largest amount of one entry, in whole units of the currency. */
export const maxUnits = 100_000_000;

export function isCurrency(value: unknown): value is Currency {
  return (
    typeof value === 'string' &&
    (currencies as readonly string[]).includes(value)
  );
}

export function decimalsOf(currency: Currency): 0 | 2 {
  return rules[currency].decimals;
}

/** Minor units in one whole unit: 100 or 1. */
export function unitOf(currency: Currency): number {
  return rules[currency].decimals === 2 ? 100 : 1;
}

export function marksOf(
  currency: Currency,
  locale: AmountLocale,
): { readonly decimal: Mark; readonly group: Mark } {
  const decimal = locale === 'en' ? '.' : rules[currency].esDecimal;
  return { decimal, group: decimal === '.' ? ',' : '.' };
}

export type AmountProblem =
  'empty' | 'number' | 'separator' | 'decimals' | 'range';

export type ParsedAmount =
  | { readonly ok: true; readonly minor: number }
  | { readonly ok: false; readonly problem: AmountProblem };

/**
 * Reads what a person typed: digits, the decimal mark of the format and `+`
 * to add several amounts («350+120»). Spaces are ignored.
 */
export function parseAmount(
  text: string,
  currency: Currency,
  locale: AmountLocale,
): ParsedAmount {
  const compact = text.replace(/\s+/g, '');
  if (compact === '') return { ok: false, problem: 'empty' };
  const { decimal } = marksOf(currency, locale);
  const places = decimalsOf(currency);
  const unit = unitOf(currency);
  let minor = 0;
  for (const term of compact.split('+')) {
    if (!/^[\d.,]+$/.test(term) || !/\d/.test(term)) {
      return { ok: false, problem: 'number' };
    }
    const marks = term.replace(/\d/g, '');
    if (marks.length > 1 || (marks.length === 1 && marks !== decimal)) {
      return { ok: false, problem: 'separator' };
    }
    const [whole = '', fraction] = term.split(decimal);
    if (whole === '') return { ok: false, problem: 'number' };
    if (fraction !== undefined) {
      if (places === 0) return { ok: false, problem: 'decimals' };
      if (fraction === '') return { ok: false, problem: 'number' };
      if (fraction.length > places) return { ok: false, problem: 'decimals' };
    }
    if (whole.replace(/^0+(?=\d)/, '').length > 9) {
      return { ok: false, problem: 'range' };
    }
    const cents =
      fraction === undefined ? 0 : Number(fraction.padEnd(places, '0'));
    minor += Number(whole) * unit + cents;
    if (minor > maxUnits * unit) return { ok: false, problem: 'range' };
  }
  return { ok: true, minor };
}

/**
 * Digits only, grouped by thousands: «1,234.50», «1.234,50» or «1.235». A
 * whole amount drops its zero cents, as the ficha writes it: «1,200».
 */
export function formatAmount(
  minor: number,
  currency: Currency,
  locale: AmountLocale,
): string {
  const { decimal, group } = marksOf(currency, locale);
  const unit = unitOf(currency);
  const sign = minor < 0 ? '-' : '';
  const absolute = Math.abs(minor);
  const whole = Math.floor(absolute / unit)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, group);
  if (unit === 1 || absolute % unit === 0) return `${sign}${whole}`;
  const cents = String(absolute % unit).padStart(2, '0');
  return `${sign}${whole}${decimal}${cents}`;
}

/** The amount with its ISO code, as the group writes it: «1,200 MXN». */
export function formatMoney(
  minor: number,
  currency: Currency,
  locale: AmountLocale,
): string {
  return `${formatAmount(minor, currency, locale)} ${currency}`;
}

/** A sample amount written in the expected format, for help and errors. */
export function sampleAmount(currency: Currency, locale: AmountLocale): string {
  const { decimal } = marksOf(currency, locale);
  return decimalsOf(currency) === 2 ? `1234${decimal}50` : '1200';
}

/** The amount as a person would type it again: no thousands marks. */
export function editableAmount(
  minor: number,
  currency: Currency,
  locale: AmountLocale,
): string {
  const { decimal } = marksOf(currency, locale);
  const unit = unitOf(currency);
  const whole = Math.floor(minor / unit);
  const cents = minor % unit;
  return unit === 1 || cents === 0
    ? String(whole)
    : `${whole}${decimal}${String(cents).padStart(2, '0')}`;
}
