/**
 * Canvas side of ADR-MMA-028: open, draw and encode, all in this browser.
 * Nothing here stores, uploads or logs the photo.
 */
import {
  exifReadLimit,
  noHiddenData,
  readHiddenData,
  type HiddenData,
} from '../domain/exif';
import { halvingSteps, workingSize, type Rect } from '../domain/geometry';
import { limits, type Size } from '../domain/requirement';

export type PhotoProblem = 'heic' | 'unreadable' | 'too-large';

export class PhotoError extends Error {
  constructor(readonly problem: PhotoProblem) {
    super(problem);
    this.name = 'PhotoError';
  }
}

export interface LoadedPhoto {
  readonly bytes: number;
  /** As the camera meant it, orientation applied. */
  readonly original: Size;
  /** Under the Canvas ceiling; what the copy is made from. */
  readonly working: Size;
  readonly source: HTMLCanvasElement;
  /** A `blob:` address for showing it; revoke with `releasePhoto`. */
  readonly url: string;
  readonly hidden: HiddenData;
}

function isHeic(file: File, head: Uint8Array) {
  if (/^image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name))
    return true;
  // ISO-BMFF `ftyp` box with a HEIF brand.
  const brand = String.fromCharCode(...head.subarray(8, 12));
  return (
    String.fromCharCode(...head.subarray(4, 8)) === 'ftyp' &&
    /^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/.test(brand)
  );
}

function isJpeg(head: Uint8Array) {
  return head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
}

export function canvas(size: Size) {
  const element = document.createElement('canvas');
  element.width = size.width;
  element.height = size.height;
  return element;
}

function context(element: HTMLCanvasElement) {
  const ctx = element.getContext('2d', { alpha: false });
  if (!ctx) throw new PhotoError('unreadable');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

export async function loadPhoto(file: File): Promise<LoadedPhoto> {
  if (file.size > limits.maxFileBytes) throw new PhotoError('too-large');
  const head = new Uint8Array(await file.slice(0, exifReadLimit).arrayBuffer());
  const heic = isHeic(file, head);
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  try {
    await image.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new PhotoError(heic ? 'heic' : 'unreadable');
  }
  // The browser applies the camera's orientation to natural sizes and draws.
  const original = { width: image.naturalWidth, height: image.naturalHeight };
  if (!original.width || !original.height) {
    URL.revokeObjectURL(url);
    throw new PhotoError('unreadable');
  }
  const working = workingSize(original);
  const source = canvas(working);
  const ctx = context(source);
  // Transparent areas of a PNG or WebP sit on white: JPG has no transparency.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, working.width, working.height);
  ctx.drawImage(image, 0, 0, working.width, working.height);
  return {
    bytes: file.size,
    original,
    working,
    source,
    url,
    hidden: isJpeg(head) ? readHiddenData(head) : noHiddenData,
  };
}

export function releasePhoto(photo: LoadedPhoto | undefined) {
  if (!photo) return;
  URL.revokeObjectURL(photo.url);
  photo.source.width = 0;
  photo.source.height = 0;
}

/**
 * Draws the framed part at the final size: successive halves first, then
 * one high-quality pass onto white.
 */
export function render(
  source: HTMLCanvasElement,
  crop: Rect,
  size: Size,
): HTMLCanvasElement {
  let current: HTMLCanvasElement = source;
  let rect: Rect = crop;
  for (const step of halvingSteps(
    { width: crop.width, height: crop.height },
    size,
  )) {
    const next = canvas(step);
    context(next).drawImage(
      current,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      0,
      0,
      step.width,
      step.height,
    );
    if (current !== source) {
      current.width = 0;
      current.height = 0;
    }
    current = next;
    rect = { x: 0, y: 0, width: step.width, height: step.height };
  }
  const out = canvas(size);
  const ctx = context(out);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.drawImage(
    current,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
    0,
    0,
    size.width,
    size.height,
  );
  if (current !== source) {
    current.width = 0;
    current.height = 0;
  }
  return out;
}

export interface EncodedPhoto {
  readonly blob: Blob;
  readonly bytes: number;
}

export function encodeJpeg(
  element: HTMLCanvasElement,
  quality: number,
): Promise<EncodedPhoto> {
  return new Promise((resolve, reject) => {
    element.toBlob(
      (blob) => {
        if (blob) resolve({ blob, bytes: blob.size });
        else reject(new Error('encode'));
      },
      'image/jpeg',
      quality,
    );
  });
}

/** Decodes the copy again: its size must be the one promised (ficha, step 7). */
export async function decodedSize(blob: Blob): Promise<Size> {
  const bitmap = await createImageBitmap(blob);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}
