/** Sizes, the crop frame and resampling steps. Pure: no DOM. */
import { limits, type Size } from './requirement';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The size a photo is worked at: the same proportion, under the Canvas
 * ceiling. The original size keeps being shown (ficha, «Píxeles de trabajo»).
 */
export function workingSize(
  original: Size,
  maxPixels: number = limits.maxWorkingPixels,
): Size {
  const pixels = original.width * original.height;
  if (pixels <= maxPixels) return original;
  const scale = Math.sqrt(maxPixels / pixels);
  let width = Math.max(1, Math.floor(original.width * scale));
  let height = Math.max(1, Math.floor(original.height * scale));
  while (width * height > maxPixels) {
    if (width >= height) width -= 1;
    else height -= 1;
  }
  return { width, height };
}

/** Where the frame sits: centre as a fraction of the photo, and zoom. */
export interface CropView {
  readonly cx: number;
  readonly cy: number;
  readonly zoom: number;
}

export const minZoom = 1;
export const maxZoom = 5;
export const centredView: CropView = { cx: 0.5, cy: 0.5, zoom: 1 };

export function sameProportion(a: Size, b: Size): boolean {
  return (
    Math.abs(a.width * b.height - b.width * a.height) <=
    Math.max(a.width, a.height, b.width, b.height) * 0.5
  );
}

/** The largest rectangle with the target's proportion inside the photo. */
function largestFrame(source: Size, target: Size): Size {
  const aspect = target.width / target.height;
  if (source.width / source.height > aspect) {
    return { width: source.height * aspect, height: source.height };
  }
  return { width: source.width, height: source.width / aspect };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Keeps the frame inside the photo and the zoom in range. */
export function clampView(source: Size, target: Size, view: CropView) {
  const zoom = clamp(
    Number.isFinite(view.zoom) ? view.zoom : 1,
    minZoom,
    maxZoom,
  );
  const frame = largestFrame(source, target);
  const halfW = frame.width / zoom / 2 / source.width;
  const halfH = frame.height / zoom / 2 / source.height;
  return {
    cx: clamp(Number.isFinite(view.cx) ? view.cx : 0.5, halfW, 1 - halfW),
    cy: clamp(Number.isFinite(view.cy) ? view.cy : 0.5, halfH, 1 - halfH),
    zoom,
  };
}

/** The part of the photo that becomes the copy, in photo pixels. */
export function cropRect(source: Size, target: Size, view: CropView): Rect {
  const safe = clampView(source, target, view);
  const frame = largestFrame(source, target);
  const width = frame.width / safe.zoom;
  const height = frame.height / safe.zoom;
  return {
    x: clamp(safe.cx * source.width - width / 2, 0, source.width - width),
    y: clamp(safe.cy * source.height - height / 2, 0, source.height - height),
    width,
    height,
  };
}

/** Moves the frame by a distance measured in frame widths and heights. */
export function panView(
  source: Size,
  target: Size,
  view: CropView,
  dxFrames: number,
  dyFrames: number,
): CropView {
  const rect = cropRect(source, target, view);
  return clampView(source, target, {
    ...view,
    cx: view.cx + (dxFrames * rect.width) / source.width,
    cy: view.cy + (dyFrames * rect.height) / source.height,
  });
}

export function zoomView(
  source: Size,
  target: Size,
  view: CropView,
  zoom: number,
): CropView {
  return clampView(source, target, { ...view, zoom });
}

/**
 * Intermediate sizes for a reduction of more than half: successive halves,
 * so the final high-quality pass never skips pixels (ficha, «Dibujar»).
 */
export function halvingSteps(from: Size, to: Size): Size[] {
  const steps: Size[] = [];
  let width = from.width;
  let height = from.height;
  while (width / 2 >= to.width && height / 2 >= to.height) {
    width = Math.round(width / 2);
    height = Math.round(height / 2);
    steps.push({ width, height });
  }
  return steps;
}

/** A size scaled by a factor, keeping the proportion, at least 1 × 1. */
export function scaleSize(size: Size, factor: number): Size {
  return {
    width: Math.max(1, Math.round(size.width * factor)),
    height: Math.max(1, Math.round(size.height * factor)),
  };
}

export function longSide(size: Size) {
  return Math.max(size.width, size.height);
}

/** A quarter turn swaps width and height. */
export function turnSize(size: Size): Size {
  return { width: size.height, height: size.width };
}
