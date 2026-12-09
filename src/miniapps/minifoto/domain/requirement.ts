/**
 * What the form asks for (ficha v01, «Entradas y límites»). Pure: no DOM.
 * 1 KB = 1000 bytes, so a result that fits counts as fitting whichever way
 * the form counts (ADR-MMA-028).
 */

export const limits = {
  minKb: 10,
  maxKb: 10_000,
  minPx: 16,
  maxPx: 8000,
  minCm: 0.5,
  maxCm: 30,
  minPpi: 72,
  maxPpi: 600,
  defaultPpi: 300,
  maxFileBytes: 50_000_000,
  /** Practical Canvas ceiling of Safari on iOS. */
  maxWorkingPixels: 16_000_000,
  /** «Como está» never shrinks the long side below this. */
  minLongSide: 320,
} as const;

export const weightShortcuts = [100, 200, 500, 1000] as const;

export type ParseError = 'empty' | 'number' | 'range';
export type Parsed<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: ParseError };

/** Accepts «2,5» and «2.5»; nothing else but digits and one separator. */
function decimal(text: string): number | undefined {
  const clean = text.trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$|^\.\d+$/.test(clean)) return undefined;
  return Number(clean);
}

/** «10.000», «10 000», «1,000»: groups of three digits after the first. */
const thousands = /^\d{1,3}(?:[.,\s\u00a0\u202f]\d{3})+$/;

/**
 * The maximum weight in KB. Copies what forms write: «200», «200 KB»,
 * «200kb», «1 MB», «1,5 MB», and thousands written with a dot or a space,
 * «10.000 KB» or «10 000 KB». KB are whole numbers, so in KB a separator
 * followed by exactly three digits groups thousands; read as a decimal,
 * «10.000» would silently become 10 KB. MB keep their decimals.
 */
export function parseWeight(text: string): Parsed<number> {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: 'empty' };
  const match = /^(.*?)\s*(kb|kib|k|mb|mib|m)?$/i.exec(trimmed);
  const unit = (match?.[2] ?? 'kb').toLowerCase();
  const digits = match?.[1] ?? '';
  const amount =
    !unit.startsWith('m') && thousands.test(digits)
      ? Number(digits.replace(/\D/g, ''))
      : decimal(digits);
  if (amount === undefined) return { ok: false, error: 'number' };
  const kb = unit.startsWith('m') ? amount * 1000 : amount;
  if (!Number.isInteger(kb)) return { ok: false, error: 'number' };
  if (kb < limits.minKb || kb > limits.maxKb)
    return { ok: false, error: 'range' };
  return { ok: true, value: kb };
}

export function parsePixels(text: string): Parsed<number> {
  const trimmed = text.trim().replace(/\s*px$/i, '');
  if (!trimmed) return { ok: false, error: 'empty' };
  if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'number' };
  const value = Number(trimmed);
  if (value < limits.minPx || value > limits.maxPx)
    return { ok: false, error: 'range' };
  return { ok: true, value };
}

export function parseCentimetres(text: string): Parsed<number> {
  const trimmed = text.trim().replace(/\s*cm$/i, '');
  if (!trimmed) return { ok: false, error: 'empty' };
  const value = decimal(trimmed);
  if (value === undefined || Math.round(value * 10) !== value * 10)
    return { ok: false, error: 'number' };
  if (value < limits.minCm || value > limits.maxCm)
    return { ok: false, error: 'range' };
  return { ok: true, value };
}

export function parsePpi(text: string): Parsed<number> {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: 'empty' };
  if (!/^\d+$/.test(trimmed)) return { ok: false, error: 'number' };
  const value = Number(trimmed);
  if (value < limits.minPpi || value > limits.maxPpi)
    return { ok: false, error: 'range' };
  return { ok: true, value };
}

/** `px = round(cm ÷ 2,54 × ppp)`: 2,5 × 3 cm at 300 ppp is 295 × 354 px. */
export function centimetresToPixels(cm: number, ppi: number): number {
  return Math.round((cm / 2.54) * ppi);
}

export type MeasureMode = 'as-is' | 'px' | 'cm';

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Shortcuts are generic on purpose (D-M3): none claims to be official. */
export const sizeShortcuts = {
  square: { mode: 'px', width: '600', height: '600' },
  idCard: { mode: 'cm', width: '2,5', height: '3' },
  passport: { mode: 'cm', width: '3,5', height: '4,5' },
} as const satisfies Record<
  string,
  { mode: MeasureMode; width: string; height: string }
>;
export type SizeShortcut = keyof typeof sizeShortcuts;

/** Bytes in the size a form understands: «196 KB», «4,2 MB». */
export function formatBytes(bytes: number, locale: string): string {
  if (bytes >= 1_000_000) {
    const mb = bytes / 1_000_000;
    return `${mb.toLocaleString(locale, {
      maximumFractionDigits: mb < 10 ? 1 : 0,
      minimumFractionDigits: mb < 10 ? 1 : 0,
    })} MB`;
  }
  // Rounded up, so a result never reads as lighter than it is and, because
  // it never exceeds the limit in bytes, never reads as heavier than allowed.
  return `${Math.max(1, Math.ceil(bytes / 1000)).toLocaleString(locale)} KB`;
}

/** Whole percent lighter, or undefined when the copy is not lighter. */
export function percentLighter(before: number, after: number) {
  if (!(before > 0) || after >= before) return undefined;
  // Rounded down: 99.6 % lighter is not «100 % lighter».
  const value = Math.floor((1 - after / before) * 100);
  return value > 0 ? value : undefined;
}
