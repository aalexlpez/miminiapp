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

export async function openPhoto(file: File): Promise<HTMLCanvasElement> {
  if (file.size > maxFileBytes) throw new Error('too-large');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    // The browser applies the camera's orientation to these sizes.
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) throw new Error('unreadable');
    const scale = Math.min(1, Math.sqrt(maxWorkingPixels / (width * height)));
    const photo = canvas({ width: width * scale, height: height * scale });
    const ctx = context(photo);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, photo.width, photo.height);
    ctx.drawImage(image, 0, 0, photo.width, photo.height);
    // An SVG that draws HTML locks the canvas: refused now, not when saving.
    ctx.getImageData(0, 0, 1, 1);
    return photo;
  } finally {
    URL.revokeObjectURL(url);
  }
}
