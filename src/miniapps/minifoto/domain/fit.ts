/**
 * «Ajustar el peso» (ficha v01, steps 4–6): the highest JPG quality whose file
 * fits, and what happens when nothing fits. The encoder is injected, so the
 * rule is tested without a browser; the browser supplies Canvas.
 */
import { limits, type Size } from './requirement';
import { longSide, scaleSize } from './geometry';

export const qualityRange = {
  min: 0.3,
  max: 0.95,
  /** Below this, the copy is delivered with a warning to check it. */
  low: 0.5,
  maxEncodings: 8,
} as const;

export interface Encoded {
  readonly bytes: number;
}

export type QualitySearch<T extends Encoded> =
  | {
      readonly fits: true;
      readonly file: T;
      readonly quality: number;
      readonly encodings: number;
    }
  | {
      readonly fits: false;
      /** The file at the lowest quality, the measure of how far it is. */
      readonly smallest: T;
      readonly encodings: number;
    };

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
}

/**
 * Binary search with at most 8 encodings. The lowest quality goes first, so
 * a size that cannot fit is known after a single encoding; then the highest,
 * which is used as is when it already fits.
 */
export async function searchQuality<T extends Encoded>(
  encode: (quality: number) => Promise<T>,
  limitBytes: number,
  signal?: AbortSignal,
): Promise<QualitySearch<T>> {
  throwIfAborted(signal);
  const lowest = await encode(qualityRange.min);
  if (lowest.bytes > limitBytes) {
    return { fits: false, smallest: lowest, encodings: 1 };
  }
  throwIfAborted(signal);
  const highest = await encode(qualityRange.max);
  if (highest.bytes <= limitBytes) {
    return {
      fits: true,
      file: highest,
      quality: qualityRange.max,
      encodings: 2,
    };
  }
  let low: number = qualityRange.min;
  let high: number = qualityRange.max;
  let best = lowest;
  let encodings = 2;
  while (encodings < qualityRange.maxEncodings) {
    throwIfAborted(signal);
    const quality = Math.round(((low + high) / 2) * 100) / 100;
    if (quality <= low || quality >= high) break;
    const file = await encode(quality);
    encodings += 1;
    if (file.bytes <= limitBytes) {
      low = quality;
      best = file;
    } else {
      high = quality;
    }
  }
  return { fits: true, file: best, quality: low, encodings };
}

/** `0,9 × √(límite ÷ obtenido)`: the next try when nothing fits. */
export function reductionFactor(limitBytes: number, obtainedBytes: number) {
  return 0.9 * Math.sqrt(limitBytes / obtainedBytes);
}

export type FitOutcome<T extends Encoded> =
  | {
      readonly kind: 'fit';
      readonly file: T;
      readonly size: Size;
      readonly quality: number;
      /** «Como está» had to shrink it to fit; the copy says so. */
      readonly reduced: boolean;
      readonly lowQuality: boolean;
      readonly encodings: number;
    }
  | {
      /** A fixed size that cannot fit: no file, and the largest that can. */
      readonly kind: 'too-big';
      readonly proposal: Size | undefined;
      readonly encodings: number;
    }
  | {
      /** Not even the smallest size «Como está» allows fits. */
      readonly kind: 'impossible';
      readonly encodings: number;
    };

const maxRounds = 12;

/**
 * Shrinks with the same proportion until a size fits, never below `floor`
 * on the long side. Returns the first size that fits, or undefined.
 */
async function shrinkUntilFits<T extends Encoded>(
  start: Size,
  firstSmallest: T,
  floor: number,
  limitBytes: number,
  encode: (size: Size, quality: number) => Promise<T>,
  signal: AbortSignal | undefined,
  count: { encodings: number },
) {
  let size = start;
  let smallest = firstSmallest;
  for (let round = 0; round < maxRounds; round += 1) {
    if (longSide(size) <= floor) return undefined;
    let next = scaleSize(size, reductionFactor(limitBytes, smallest.bytes));
    if (longSide(next) >= longSide(size)) {
      next = scaleSize(size, 0.9);
    }
    if (longSide(next) < floor) {
      next = scaleSize(size, floor / longSide(size));
    }
    size = next;
    const search = await searchQuality(
      (quality) => encode(size, quality),
      limitBytes,
      signal,
    );
    count.encodings += search.encodings;
    if (search.fits) return { size, search };
    smallest = search.smallest;
  }
  return undefined;
}

export async function fitPhoto<T extends Encoded>(options: {
  readonly size: Size;
  /** «Como está» may shrink; a fixed size never changes on its own. */
  readonly fixed: boolean;
  readonly limitBytes: number;
  readonly encode: (size: Size, quality: number) => Promise<T>;
  readonly signal?: AbortSignal;
}): Promise<FitOutcome<T>> {
  const { size, fixed, limitBytes, encode, signal } = options;
  const first = await searchQuality(
    (quality) => encode(size, quality),
    limitBytes,
    signal,
  );
  const count = { encodings: first.encodings };
  const fitted = (
    at: Size,
    search: Extract<QualitySearch<T>, { fits: true }>,
  ): FitOutcome<T> => ({
    kind: 'fit',
    file: search.file,
    size: at,
    quality: search.quality,
    reduced: at !== size,
    lowQuality: search.quality < qualityRange.low,
    encodings: count.encodings,
  });
  if (first.fits) return fitted(size, first);
  const floor = fixed ? limits.minPx : limits.minLongSide;
  const found = await shrinkUntilFits(
    size,
    first.smallest,
    floor,
    limitBytes,
    encode,
    signal,
    count,
  );
  if (fixed) {
    return {
      kind: 'too-big',
      proposal: found?.size,
      encodings: count.encodings,
    };
  }
  if (!found) return { kind: 'impossible', encodings: count.encodings };
  return fitted(found.size, found.search);
}
