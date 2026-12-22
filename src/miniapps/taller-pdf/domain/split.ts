/**
 * «Separar» (ficha, «Salidas»): which table positions go in each PDF. Positions
 * are 0-based here; the ranges a person writes are numbered from 1.
 */
export const EVERY_MIN = 1;
export const EVERY_MAX = 100;

export type RangeProblem = 'empty' | 'syntax' | 'outside' | 'backwards';

export type RangeResult =
  | { readonly ok: true; readonly groups: number[][] }
  | {
      readonly ok: false;
      readonly problem: RangeProblem;
      /** The part of the text that is wrong, to quote it back. */
      readonly part: string;
    };

const span = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

export function eachPage(total: number): number[][] {
  return span(0, total - 1).map((index) => [index]);
}

export function everyN(total: number, n: number): number[][] {
  const groups: number[][] = [];
  for (let from = 0; from < total; from += n) {
    groups.push(span(from, Math.min(total, from + n) - 1));
  }
  return groups;
}

/** A whole number from 1 to 100, or null. */
export function readEvery(text: string): number | null {
  const value = text.trim();
  if (!/^\d{1,3}$/.test(value)) return null;
  const n = Number(value);
  return n >= EVERY_MIN && n <= EVERY_MAX ? n : null;
}

/**
 * `1-3, 5, 8-`: single pages, closed ranges, ranges open to the end (`8-`)
 * or from the start (`-3`). Commas or semicolons; any dash, the minus sign
 * and the typographic hyphens included (ficha, 2026-12-21). Each part is one
 * PDF, in the order written.
 */
export function parseRanges(text: string, total: number): RangeResult {
  const parts = text
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return { ok: false, problem: 'empty', part: '' };
  const groups: number[][] = [];
  for (const part of parts) {
    const match =
      /^(\d*)\s*[-\u2010\u2011\u2013\u2014\u2212]\s*(\d*)$|^(\d+)$/.exec(part);
    if (!match || (match[3] === undefined && !match[1] && !match[2])) {
      return { ok: false, problem: 'syntax', part };
    }
    const from = Number(match[3] ?? (match[1] || 1));
    const to = Number(match[3] ?? (match[2] || total));
    if (from < 1 || to < 1 || from > total || to > total) {
      return { ok: false, problem: 'outside', part };
    }
    if (from > to) return { ok: false, problem: 'backwards', part };
    groups.push(span(from - 1, to - 1));
  }
  return { ok: true, groups };
}
