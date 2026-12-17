/**
 * Thumbnails (ficha, «Llegan las páginas»): drawn one at a time, only for pages
 * near the view, and paused while a page is being dragged so the table keeps
 * answering (INP ≤ 200 ms). Each one is kept as a small JPG `blob:` address and
 * its canvas is freed at once.
 */
import { limited, loadPdfJs, type ViewerDoc, WorkerReset } from './pdfjs';

/** CSS pixels of the widest thumbnail; drawn at up to 2× for sharp screens. */
export const THUMB_WIDTH = 200;

type Draw = () => Promise<string>;

interface Job {
  readonly key: string;
  readonly draw: Draw;
  readonly resolve: (url: string) => void;
  readonly reject: (error: unknown) => void;
}

let paused = false;
let running = false;
const queue: Job[] = [];
const waiting: (() => void)[] = [];

async function pump(): Promise<void> {
  if (running) return;
  running = true;
  try {
    for (let job = queue.shift(); job; job = queue.shift()) {
      while (paused) await new Promise<void>((go) => waiting.push(go));
      try {
        job.resolve(await job.draw());
      } catch (error) {
        job.reject(error);
      }
      // Give the page a frame between thumbnails.
      await new Promise((next) => setTimeout(next, 0));
    }
  } finally {
    running = false;
  }
}

/** Waits while paused; used between drawing steps of a running thumbnail. */
function whenRunning(): Promise<void> {
  return paused
    ? new Promise<void>((go) => waiting.push(go))
    : Promise.resolve();
}

export function pauseThumbs(): void {
  paused = true;
}

export function resumeThumbs(): void {
  paused = false;
  for (const go of waiting.splice(0)) go();
}

export class ThumbCancelled extends Error {}

/** Asks for a thumbnail; the newest request is served first. */
export function requestThumb(key: string, draw: Draw): Promise<string> {
  return new Promise((resolve, reject) => {
    queue.unshift({ key, draw, resolve, reject });
    void pump();
  });
}

export function cancelThumb(key: string): void {
  for (let i = queue.length - 1; i >= 0; i--) {
    if (queue[i]!.key === key) {
      queue[i]!.reject(new ThumbCancelled());
      queue.splice(i, 1);
    }
  }
}

/**
 * Draws one PDF page at its own rotation; the table's turn is applied by CSS.
 * If another page's time limit replaced the worker meanwhile, it tries once
 * more on the new one; its own time limit gives «Sin vista previa».
 */
export async function drawPdfThumb(
  source: ViewerDoc,
  index: number,
  again = true,
): Promise<string> {
  try {
    return await drawOnce(await source.get(), index);
  } catch (error) {
    if (again && error instanceof WorkerReset)
      return drawPdfThumb(source, index, false);
    throw error;
  }
}

async function drawOnce(
  doc: Awaited<ReturnType<ViewerDoc['get']>>,
  index: number,
): Promise<string> {
  const pdfjs = await loadPdfJs();
  const page = await limited(doc.getPage(index + 1));
  const base = page.getViewport({ scale: 1 });
  const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
  const longest = Math.max(base.width, base.height);
  const viewport = page.getViewport({ scale: (THUMB_WIDTH * ratio) / longest });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  try {
    const task = page.render({
      canvas,
      viewport,
      annotationMode: pdfjs.AnnotationMode.DISABLE,
      background: '#ffffff',
    });
    // pdf.js draws in 15 ms slices; hold the next slice while dragging.
    task.onContinue = (next: () => void) => void whenRunning().then(next);
    await limited(
      task.promise,
      () => task.cancel(),
      () => paused,
    );
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, 'image/jpeg', 0.82),
    );
    if (!blob) throw new Error('No thumbnail');
    return URL.createObjectURL(blob);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    page.cleanup();
  }
}

/** A photo's thumbnail, upright, at the same size. */
export async function drawPhotoThumb(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: 'from-image',
  });
  try {
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const scale = Math.min(
      1,
      (THUMB_WIDTH * ratio) / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = new OffscreenCanvas(
      Math.max(1, Math.round(bitmap.width * scale)),
      Math.max(1, Math.round(bitmap.height * scale)),
    );
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No thumbnail');
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return URL.createObjectURL(
      await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.82 }),
    );
  } finally {
    bitmap.close();
  }
}
