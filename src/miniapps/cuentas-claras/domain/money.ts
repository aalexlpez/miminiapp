/**
 * Amounts in Cuentas claras (ficha v04, D-C3 and D-C10). One currency, written
 * with the `$` sign; amounts live as whole cents. Spanish writes «$1.234,50»
 * and English «$1,234.50». Reading is strict: a separator that does not belong
 * to the format is an error, never a guess.
 */

export type AmountLocale = 'es' | 'en';

type Mark = '.' | ',';

/** The sign that goes before every amount. */
export const moneySign = '$';

/** Cents in one dollar: amounts allow up to two decimals. */
const unit = 100;
const places = 2;

/**
 * Currencies of the first version (ficha v02), kept only to convert accounts
 * saved before the single currency: COP and CLP had no cents.
 */
export const legacyUnits: Readonly<Record<string, number>> = {
  MXN: 100,
  PEN: 100,
  USD: 100,
  ARS: 100,
  EUR: 100,
  COP: 1,
  CLP: 1,
};

/** Largest amount of one entry, in whole units of the currency. */
export const maxUnits = 100_000_000;

/** Minor units in one whole unit. */
export const centsPerUnit = unit;

export function marksOf(locale: AmountLocale): {
  readonly decimal: Mark;
  readonly group: Mark;
} {
  return locale === 'en'
    ? { decimal: '.', group: ',' }
    : { decimal: ',', group: '.' };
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
export function parseAmount(text: string, locale: AmountLocale): ParsedAmount {
  const compact = text.replace(/\s+/g, '');
  if (compact === '') return { ok: false, problem: 'empty' };
  const { decimal } = marksOf(locale);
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
 * Digits only, grouped by thousands: «1,234.50» or «1.234,50». A whole amount
 * drops its zero cents, as the ficha writes it: «1.200».
 */
export function formatAmount(minor: number, locale: AmountLocale): string {
  const { decimal, group } = marksOf(locale);
  const sign = minor < 0 ? '-' : '';
  const absolute = Math.abs(minor);
  const whole = Math.floor(absolute / unit)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, group);
  if (absolute % unit === 0) return `${sign}${whole}`;
  const cents = String(absolute % unit).padStart(2, '0');
  return `${sign}${whole}${decimal}${cents}`;
}

/** The amount with its sign, as the group writes it: «$1.200». */
export function formatMoney(minor: number, locale: AmountLocale): string {
  const amount = formatAmount(minor, locale);
  return amount.startsWith('-')
    ? `-${moneySign}${amount.slice(1)}`
    : `${moneySign}${amount}`;
}

/** A sample amount written in the expected format, for help and errors. */
export function sampleAmount(locale: AmountLocale): string {
  return `1234${marksOf(locale).decimal}50`;
}

/** The amount as a person would type it again: no thousands marks. */
export function editableAmount(minor: number, locale: AmountLocale): string {
  const { decimal } = marksOf(locale);
  const whole = Math.floor(minor / unit);
  const cents = minor % unit;
  return cents === 0
    ? String(whole)
    : `${whole}${decimal}${String(cents).padStart(2, '0')}`;
}
