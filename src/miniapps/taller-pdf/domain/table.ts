/**
 * The table (ficha, «La mesa»): an ordered list of pages. Each page points at
 * its source and keeps its accumulated turn. Operations return a new list and
 * never touch the sources.
 */
export type Turn = 0 | 90 | 180 | 270;

export interface TablePage {
  readonly id: string;
  readonly sourceId: string;
  /** 0-based page in the source PDF; always 0 for a photo. */
  readonly sourceIndex: number;
  readonly turn: Turn;
}

export function addTurn(turn: number, quarterTurns = 1): Turn {
  return ((((turn + 90 * quarterTurns) % 360) + 360) % 360) as Turn;
}

export function rotatePages(
  pages: readonly TablePage[],
  ids: ReadonlySet<string>,
): TablePage[] {
  return pages.map((page) =>
    ids.has(page.id) ? { ...page, turn: addTurn(page.turn) } : page,
  );
}

export function removePages(
  pages: readonly TablePage[],
  ids: ReadonlySet<string>,
): TablePage[] {
  return pages.filter((page) => !ids.has(page.id));
}

/** Moves one page to `to` (0-based, clamped). Unknown ids leave the list as it is. */
export function movePage(
  pages: readonly TablePage[],
  id: string,
  to: number,
): TablePage[] {
  const from = pages.findIndex((page) => page.id === id);
  if (from < 0) return [...pages];
  const next = [...pages];
  const [page] = next.splice(from, 1);
  const target = Math.max(0, Math.min(next.length, Math.trunc(to)));
  next.splice(target, 0, page!);
  return next;
}

/** Sources still used by at least one page. */
export function usedSources(pages: readonly TablePage[]): Set<string> {
  return new Set(pages.map((page) => page.sourceId));
}
