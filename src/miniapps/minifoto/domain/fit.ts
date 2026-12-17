/**
 * «Ajustar el peso» (ficha v01, steps 4–6, with Q7 and Q8): the highest JPG
 * quality whose file fits, and what happens when nothing fits. The encoder is
 * injected, so the rule is tested without a browser; the browser supplies
 * Canvas.
 */
import { limits, type Size } from './requirement';
import { longSide, scaleSize, shortSide } from './geometry';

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
 * which is used as is when it already fits. `lowest` is 0.30 unless a rule
 * asks for more.
 */
export async function searchQuality<T extends Encoded>(
  encode: (quality: number) => Promise<T>,
  limitBytes: number,
  signal?: AbortSignal,
  floorQuality: number = qualityRange.min,
): Promise<QualitySearch<T>> {
  throwIfAborted(signal);
  const lowest = await encode(floorQuality);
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
  let low: number = floorQuality;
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
 * on the side `side` measures. Returns the first size that fits, or
 * undefined.
 */
async function shrinkUntilFits<T extends Encoded>(
  start: Size,
  firstSmallest: T,
  floor: number,
  side: (size: Size) => number,
  limitBytes: number,
  encode: (size: Size, quality: number) => Promise<T>,
  signal: AbortSignal | undefined,
  count: { encodings: number },
  floorQuality: number,
) {
  let size = start;
  let smallest = firstSmallest;
  for (let round = 0; round < maxRounds; round += 1) {
    if (side(size) <= floor) return undefined;
    let next = scaleSize(size, reductionFactor(limitBytes, smallest.bytes));
    if (longSide(next) >= longSide(size)) {
      next = scaleSize(size, 0.9);
    }
    if (side(next) < floor) {
      next = scaleSize(size, floor / side(size));
    }
    size = next;
    const search = await searchQuality(
      (quality) => encode(size, quality),
      limitBytes,
      signal,
      floorQuality,
    );
    count.encodings += search.encodings;
    if (search.fits) return { size, search };
    smallest = search.smallest;
  }
  return undefined;
}

/**
 * The ficha's steps 4–6. «Como está» (not fixed) adds two rules:
 * - Q8: when the photo already weighs less than the limit, the copy is not
 *   heavier than the photo if it can match it at its size and a quality of
 *   0.50 or more; otherwise the limit rules.
 * - Q7: the size shrinks before the quality goes below 0.50. Only when not
 *   even the smallest size fits at 0.50 is the copy delivered with less
 *   detail, at that size and with the warning.
 * A fixed size uses the whole range of quality, as before.
 */
export async function fitPhoto<T extends Encoded>(options: {
  readonly size: Size;
  /** «Como está» may shrink; a fixed size never changes on its own. */
  readonly fixed: boolean;
  readonly limitBytes: number;
  /** What the chosen photo weighs, for Q8. */
  readonly originalBytes?: number;
  readonly encode: (size: Size, quality: number) => Promise<T>;
  readonly signal?: AbortSignal;
}): Promise<FitOutcome<T>> {
  const { size, fixed, limitBytes, originalBytes, signal } = options;
  // Two searches can try the same size and quality: encode each only once.
  const encoded = new Map<string, Promise<T>>();
  const encode = (at: Size, quality: number) => {
    const key = `${at.width}x${at.height}@${quality}`;
    let file = encoded.get(key);
    if (!file) {
      file = options.encode(at, quality);
      encoded.set(key, file);
    }
    return file;
  };
  const count = { encodings: 0 };
  const search = async (at: Size, limit: number, floorQuality: number) => {
    const found = await searchQuality(
      (quality) => encode(at, quality),
      limit,
      signal,
      floorQuality,
    );
    count.encodings += found.encodings;
    return found;
  };
  const fitted = (
    at: Size,
    found: Extract<QualitySearch<T>, { fits: true }>,
  ): FitOutcome<T> => ({
    kind: 'fit',
    file: found.file,
    size: at,
    quality: found.quality,
    reduced: at !== size,
    lowQuality: found.quality < qualityRange.low,
    encodings: count.encodings,
  });

  if (!fixed && originalBytes !== undefined && originalBytes < limitBytes) {
    const lighter = await search(size, originalBytes, qualityRange.low);
    if (lighter.fits) return fitted(size, lighter);
  }
  const floorQuality = fixed ? qualityRange.min : qualityRange.low;
  const first = await search(size, limitBytes, floorQuality);
  if (first.fits) return fitted(size, first);
  // A fixed size is proposed back to the size fields, which take 16 px or
  // more on each side; «Como está» stops at 320 px on the long side.
  const floor = fixed ? limits.minPx : limits.minLongSide;
  const found = await shrinkUntilFits(
    size,
    first.smallest,
    floor,
    fixed ? shortSide : longSide,
    limitBytes,
    encode,
    signal,
    count,
    floorQuality,
  );
  if (fixed) {
    return {
      kind: 'too-big',
      proposal: found?.size,
      encodings: count.encodings,
    };
  }
  if (found) return fitted(found.size, found.search);
  // Not even the smallest size fits at 0.50: the whole range, at that size.
  const smallest =
    longSide(size) > floor ? scaleSize(size, floor / longSide(size)) : size;
  const last = await search(smallest, limitBytes, qualityRange.min);
  if (last.fits) return fitted(smallest, last);
  return { kind: 'impossible', encodings: count.encodings };
}
