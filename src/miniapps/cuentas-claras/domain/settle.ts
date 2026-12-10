/**
 * The fewest payments that leave everyone square (ficha v02, «Reparto y
 * pagos» 5). The people with a balance are split into as many independent
 * groups summing to zero as possible; a group of k people needs k − 1
 * payments, and no set of payments can do better. Up to 15 people the
 * search over subsets costs O(n · 2ⁿ).
 */
import type { Balances, PersonId, Transfer } from './split';

/** Largest group the exact search accepts. */
export const maxSettlePeople = 15;

export interface Settlement {
  readonly transfers: readonly Transfer[];
  /** Independent groups, each in list order. */
  readonly groups: readonly (readonly PersonId[])[];
}

/**
 * Same balances, same answer: ties are broken by list order, and inside a
 * group the largest debt pays the largest credit first.
 */
export function settle(balances: Balances): Settlement {
  const members = [...balances].filter(([, value]) => value !== 0);
  if (members.length > maxSettlePeople) {
    throw new RangeError(
      `At most ${maxSettlePeople} people can be settled exactly.`,
    );
  }
  const groups = zeroSumGroups(members.map(([, value]) => value)).map((group) =>
    group.map((index) => members[index]!),
  );
  const transfers = groups.flatMap((group) => settleGroup(group));
  return {
    transfers,
    groups: groups.map((group) => group.map(([id]) => id)),
  };
}

/**
 * Partition of indexes into the most groups whose values sum to zero.
 * best[mask] is the most zero prefixes along some order of the mask; the
 * order that reaches it is rebuilt by removing, at each step, the lowest
 * index that keeps the optimum.
 */
function zeroSumGroups(values: readonly number[]): number[][] {
  const size = values.length;
  if (size === 0) return [];
  const full = (1 << size) - 1;
  const sum = new Float64Array(full + 1);
  const best = new Int8Array(full + 1);
  for (let mask = 1; mask <= full; mask++) {
    const low = 31 - Math.clz32(mask & -mask);
    sum[mask] = sum[mask & (mask - 1)]! + values[low]!;
    let top = 0;
    for (let rest = mask; rest !== 0; rest &= rest - 1) {
      const bit = rest & -rest;
      const candidate = best[mask ^ bit]!;
      if (candidate > top) top = candidate;
    }
    best[mask] = top + (sum[mask] === 0 ? 1 : 0);
  }
  // Walk back from the full set; the removed indexes, reversed, are the order.
  const order: number[] = [];
  let mask = full;
  while (mask !== 0) {
    const gain = sum[mask] === 0 ? 1 : 0;
    for (let index = 0; index < size; index++) {
      const bit = 1 << index;
      if ((mask & bit) !== 0 && best[mask ^ bit]! + gain === best[mask]) {
        order.push(index);
        mask ^= bit;
        break;
      }
    }
  }
  order.reverse();
  const groups: number[][] = [];
  let current: number[] = [];
  let running = 0;
  for (const index of order) {
    current.push(index);
    running += values[index]!;
    if (running === 0) {
      groups.push(current.sort((a, b) => a - b));
      current = [];
    }
  }
  return groups.sort((a, b) => a[0]! - b[0]!);
}

/** Largest debt pays largest credit; ties go to whoever comes first. */
function settleGroup(
  group: readonly (readonly [PersonId, number])[],
): Transfer[] {
  const debts = group
    .map(([id, value], index) => ({ id, left: -value, index }))
    .filter((entry) => entry.left > 0);
  const credits = group
    .map(([id, value], index) => ({ id, left: value, index }))
    .filter((entry) => entry.left > 0);
  const transfers: Transfer[] = [];
  const largest = (entries: typeof debts) =>
    entries.reduce<(typeof debts)[number] | undefined>(
      (top, entry) =>
        entry.left > 0 && (top === undefined || entry.left > top.left)
          ? entry
          : top,
      undefined,
    );
  for (;;) {
    const debt = largest(debts);
    const credit = largest(credits);
    if (debt === undefined || credit === undefined) break;
    const amount = Math.min(debt.left, credit.left);
    transfers.push({ from: debt.id, to: credit.id, amount });
    debt.left -= amount;
    credit.left -= amount;
  }
  return transfers;
}
