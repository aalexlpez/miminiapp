/**
 * Optional tip on one bill (ficha, «Reparto y pagos» 3, D-C5): 10 %, 15 % or
 * a fixed amount, put by one person. Base contributions exclude it. Each
 * person's part of the tip is their share of the total with tip minus their
 * share of the base total, so the final total keeps one order of split.
 */
import { extraUnits, splitEven, type PersonId, type Transfer } from './split';

export const tipRates = [10, 15] as const;
export type TipRate = (typeof tipRates)[number];

/** Percentage of the base total, to the nearest minor unit, ties up. */
export function percentTip(base: number, rate: TipRate): number {
  // base × rate stays far below 2^53: base ≤ 15 × 10^10 minor units.
  return Math.floor((base * rate + 50) / 100);
}

export interface TipSplit {
  readonly tip: number;
  readonly payer: PersonId;
  /** Shares of the total with tip, in list order. */
  readonly shares: ReadonlyMap<PersonId, number>;
  /** Each person's part of the tip. */
  readonly parts: ReadonlyMap<PersonId, number>;
  /** Who covers one more minor unit of tip, so the breakdown can say why. */
  readonly extra: readonly PersonId[];
}

export function splitTip(
  people: readonly PersonId[],
  base: number,
  tip: number,
  payer: PersonId,
): TipSplit {
  const before = splitEven(base, people.length);
  const after = splitEven(base + tip, people.length);
  const shares = new Map<PersonId, number>();
  const parts = new Map<PersonId, number>();
  const tipParts: number[] = [];
  people.forEach((id, index) => {
    const share = after[index] ?? 0;
    const part = share - (before[index] ?? 0);
    shares.set(id, share);
    parts.set(id, part);
    tipParts.push(part);
  });
  return {
    tip,
    payer,
    shares,
    parts,
    extra: tip > 0 ? extraUnits(people, tipParts) : [],
  };
}

/** Before simplifying, everyone pays the tip payer their part of the tip. */
export function rawTipTransfers(split: TipSplit): Transfer[] {
  return [...split.parts]
    .filter(([id, part]) => id !== split.payer && part > 0)
    .map(([id, part]) => ({ from: id, to: split.payer, amount: part }));
}
