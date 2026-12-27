/** Opens a photo in this browser. Nothing here stores or sends it. */
import type { Size } from '../domain/mark';

export const maxFileBytes = 50 * 1024 * 1024;
const maxWorkingPixels = 16_000_000;

export function canvas({ width, height }: Size) {
  const element = document.createElement('canvas');
  element.width = Math.max(1, Math.round(width));
  element.height = Math.max(1, Math.round(height));
  return element;
}

export function context(element: HTMLCanvasElement) {
  const ctx = element.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

/** Gives the memory back without waiting for the browser. */
export function release(element: HTMLCanvasElement | null | undefined) {
  if (!element) return;
  element.width = 0;
  element.height = 0;
}

/** Fits a size under a number of pixels on its longer side. */
export function fit({ width, height }: Size, longSide: number): Size {
  const scale = Math.min(1, longSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Halves first and one last pass: small text stays readable. */
export function scaled(source: HTMLCanvasElement, size: Size) {
  let current = source;
  while (current.width / 2 >= size.width && current.height / 2 >= size.height) {
    const next = canvas({
      width: current.width / 2,
      height: current.height / 2,
    });
    context(next).drawImage(current, 0, 0, next.width, next.height);
    if (current !== source) release(current);
    current = next;
  }
  const out = canvas(size);
  context(out).drawImage(current, 0, 0, out.width, out.height);
  if (current !== source) release(current);
  return out;
}

/** The size a side of the document has in the copy. */
export const longestSide = 2000;

export type PhotoProblem = 'heic' | 'pdf' | 'unreadable' | 'tooLarge';

export class PhotoError extends Error {
  constructor(readonly problem: PhotoProblem) {
    super(problem);
    this.name = 'PhotoError';
  }
}

const heifBrands = /^(?:heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/;

/** What the file says it is in its first bytes, not in its name. */
async function kindOf(file: File) {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const text = String.fromCharCode(...head);
  if (text.startsWith('\xff\xd8\xff')) return 'photo';
  if (text.startsWith('\x89PNG')) return 'photo';
  if (text.startsWith('RIFF') && text.startsWith('WEBP', 8)) return 'photo';
  if (text.startsWith('ftyp', 4) && heifBrands.test(text.slice(8, 12)))
    return 'heic';
  return text.startsWith('%PDF') ? 'pdf' : 'unreadable';
}

/** The photo, upright and already at the size it will have in the copy. */
export async function openPhoto(file: File): Promise<HTMLCanvasElement> {
  if (file.size > maxFileBytes) throw new PhotoError('tooLarge');
  const kind = await kindOf(file).catch(() => 'unreadable' as const);
  if (kind === 'pdf' || kind === 'unreadable') throw new PhotoError(kind);
  const problem = kind === 'heic' ? 'heic' : 'unreadable';
  const url = URL.createObjectURL(file);
  let working: HTMLCanvasElement | undefined;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    // The browser applies the camera's orientation to these sizes.
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) throw new PhotoError(problem);
    const scale = Math.min(1, Math.sqrt(maxWorkingPixels / (width * height)));
    working = canvas({ width: width * scale, height: height * scale });
    const ctx = context(working);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, working.width, working.height);
    ctx.drawImage(image, 0, 0, working.width, working.height);
    return scaled(working, fit(working, longestSide));
  } catch {
    throw new PhotoError(problem);
  } finally {
    release(working);
    URL.revokeObjectURL(url);
  }
}

/** A quarter turn to the right, in a new canvas. */
export function turned(photo: HTMLCanvasElement) {
  const out = canvas({ width: photo.height, height: photo.width });
  const ctx = context(out);
  ctx.setTransform(0, 1, -1, 0, out.width, 0);
  ctx.drawImage(photo, 0, 0);
  return out;
}
