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
 * Reads one amount (ficha v05): digits and the decimal mark of the format,
 * with up to two decimals; a mark with nothing after it counts as no cents.
 * Spaces are ignored. There are no sums: `+` is not a number.
 */
export function parseAmount(text: string, locale: AmountLocale): ParsedAmount {
  const compact = text.replace(/\s+/g, '');
  if (compact === '') return { ok: false, problem: 'empty' };
  if (!/^[\d.,]+$/.test(compact) || !/\d/.test(compact)) {
    return { ok: false, problem: 'number' };
  }
  const { decimal } = marksOf(locale);
  const marks = compact.replace(/\d/g, '');
  if (marks.length > 1 || (marks.length === 1 && marks !== decimal)) {
    return { ok: false, problem: 'separator' };
  }
  const [whole = '', fraction = ''] = compact.split(decimal);
  if (whole === '') return { ok: false, problem: 'number' };
  if (fraction.length > places) return { ok: false, problem: 'decimals' };
  if (whole.replace(/^0+(?=\d)/, '').length > 9) {
    return { ok: false, problem: 'range' };
  }
  const minor = Number(whole) * unit + Number(fraction.padEnd(places, '0'));
  if (minor > maxUnits * unit) return { ok: false, problem: 'range' };
  return { ok: true, minor };
}

/** Whole digits a field takes: one more than the largest amount needs. */
const wholeDigits = 9;

/**
 * What an amount field keeps of what was typed or pasted (ficha v05): digits
 * and one decimal mark with up to two decimals, shown with the mark of the
 * language. A point and a comma both work as the mark, since the number pad
 * of a phone shows one or the other by region; three digits or more after a
 * mark mean it was a thousands separator, and it goes: «1.200» keeps «1200».
 * Anything else is not written.
 */
export function typedAmount(text: string, locale: AmountLocale): string {
  const kept = text.replace(/[^\d.,]/g, '');
  const last = Math.max(kept.lastIndexOf('.'), kept.lastIndexOf(','));
  if (last === -1) return kept.slice(0, wholeDigits);
  const before = kept.slice(0, last).replace(/[.,]/g, '');
  const after = kept.slice(last + 1);
  if (after.length > places) return `${before}${after}`.slice(0, wholeDigits);
  const whole = before.slice(0, wholeDigits);
  return `${whole === '' ? '0' : whole}${marksOf(locale).decimal}${after}`;
}

/**
 * A saved amount read in the other language (ficha v06). What the field writes
 * (digits and one mark with up to two decimals) cannot hold a thousands
 * separator, so its mark becomes the decimal mark of this language: «1234,50»
 * reads «1234.50» in English. Anything else stays as it was and is read
 * strictly.
 */
export function amountIn(text: string, locale: AmountLocale): string {
  const match = /^(\d+)[.,](\d{0,2})$/.exec(text);
  return match
    ? `${match[1] ?? ''}${marksOf(locale).decimal}${match[2] ?? ''}`
    : text;
}

/**
 * A sum saved before the ficha v05 («350+120», «12,5+3»), turned into its
 * total with the same decimal mark. Anything else, or a sum that mixes marks,
 * stays as it was and is read as usual.
 */
export function legacySum(text: string): string {
  if (!text.includes('+')) return text;
  let mark: Mark | undefined;
  let minor = 0;
  for (const term of text.replace(/\s+/g, '').split('+')) {
    const match = /^(\d+)(?:([.,])(\d{0,2}))?$/.exec(term);
    if (!match) return text;
    const [, whole = '', found, fraction = ''] = match;
    if (found !== undefined) {
      if (mark !== undefined && mark !== found) return text;
      mark = found as Mark;
    }
    minor += Number(whole) * unit + Number(fraction.padEnd(places, '0'));
  }
  const whole = Math.floor(minor / unit);
  const cents = minor % unit;
  return cents === 0
    ? String(whole)
    : `${whole}${mark ?? '.'}${String(cents).padStart(2, '0')}`;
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
