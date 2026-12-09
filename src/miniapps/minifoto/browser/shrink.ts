/** One run of the ficha's calculation, from the framed photo to a checked file. */
import { fitPhoto, type FitOutcome } from '../domain/fit';
import { scaleSize, type Rect } from '../domain/geometry';
import type { Size } from '../domain/requirement';
import {
  decodedSize,
  encodeJpeg,
  render,
  type EncodedPhoto,
  type LoadedPhoto,
} from './image';

export interface ShrinkRequest {
  readonly photo: LoadedPhoto;
  readonly crop: Rect;
  /** The size asked for; for «Como está», the framed part as it is. */
  readonly size: Size;
  readonly fixed: boolean;
  readonly limitBytes: number;
  readonly signal: AbortSignal;
}

export type ShrinkOutcome =
  | (Extract<FitOutcome<EncodedPhoto>, { kind: 'fit' }> & {
      readonly ms: number;
    })
  | (Exclude<FitOutcome<EncodedPhoto>, { kind: 'fit' }> & {
      readonly ms: number;
    })
  | { readonly kind: 'failed'; readonly ms: number };

const yieldToPaint = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 0));

export async function shrink(request: ShrinkRequest): Promise<ShrinkOutcome> {
  const started = performance.now();
  const { photo, crop, size, fixed, limitBytes, signal } = request;
  // Q8: «Como está» does not give back a copy heavier than the photo.
  const originalBytes = fixed ? undefined : photo.bytes;
  // One drawing per size: a quality search reuses it for every encoding.
  let drawn: { key: string; element: HTMLCanvasElement } | undefined;
  const drawAt = (at: Size) => {
    const key = `${at.width}x${at.height}`;
    if (drawn?.key !== key) {
      if (drawn) {
        drawn.element.width = 0;
        drawn.element.height = 0;
      }
      drawn = { key, element: render(photo.source, crop, at) };
    }
    return drawn.element;
  };
  try {
    await yieldToPaint();
    const outcome = await fitPhoto({
      size,
      fixed,
      limitBytes,
      originalBytes,
      signal,
      encode: async (at, quality) => {
        const element = drawAt(at);
        await yieldToPaint();
        return encodeJpeg(element, quality);
      },
    });
    const ms = performance.now() - started;
    if (outcome.kind !== 'fit') return { ...outcome, ms };
    // Step 7: never deliver a file that is heavier or another size.
    const decoded = await decodedSize(outcome.file.blob);
    if (
      outcome.file.bytes > limitBytes ||
      decoded.width !== outcome.size.width ||
      decoded.height !== outcome.size.height
    ) {
      return { kind: 'failed', ms };
    }
    return { ...outcome, ms: performance.now() - started };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError')
      throw error;
    return { kind: 'failed', ms: performance.now() - started };
  } finally {
    if (drawn) {
      drawn.element.width = 0;
      drawn.element.height = 0;
    }
  }
}

/** «Como está»: the framed part at the working size. */
export function asIsSize(crop: Rect): Size {
  return scaleSize(
    { width: Math.round(crop.width), height: Math.round(crop.height) },
    1,
  );
}
