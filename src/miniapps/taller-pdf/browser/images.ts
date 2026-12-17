/**
 * «Guardar como imágenes» (ficha, «Salidas»): every page of an already written
 * PDF drawn to a JPG at 150 or 300 ppp, quality 0.90 on white, never above
 * 16 MP. Drawing the written PDF, not the sources, keeps the turn and the photo
 * sheets exactly as in «Descargar PDF».
 */
import { limited, loadPdfJs, openPdf } from './pdfjs';

export const IMAGE_QUALITY = 0.9;
export const MAX_PIXELS = 16_000_000;
export type Resolution = 150 | 300;

/** Pixel size of a page `width` × `height` points at `dpi`, within 16 MP. */
export function imageSize(
  width: number,
  height: number,
  dpi: Resolution,
): { width: number; height: number; scale: number; reduced: boolean } {
  let scale = dpi / 72;
  const pixels = width * scale * (height * scale);
  const reduced = pixels > MAX_PIXELS;
  if (reduced) scale *= Math.sqrt(MAX_PIXELS / pixels) * 0.999;
  return {
    width: Math.floor(width * scale),
    height: Math.floor(height * scale),
    scale,
    reduced,
  };
}

export interface ImageOutput {
  readonly images: Blob[];
  /** Some page had to be drawn smaller to stay within 16 MP. */
  readonly reduced: boolean;
}

export async function drawImages(
  pdf: Uint8Array,
  dpi: Resolution,
  progress: (done: number, total: number) => void,
): Promise<ImageOutput> {
  const pdfjs = await loadPdfJs();
  const doc = await openPdf(pdf);
  const images: Blob[] = [];
  let reduced = false;
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      progress(n - 1, doc.numPages);
      const page = await limited(doc.getPage(n));
      const base = page.getViewport({ scale: 1 });
      const size = imageSize(base.width, base.height, dpi);
      reduced ||= size.reduced;
      const canvas = document.createElement('canvas');
      canvas.width = size.width;
      canvas.height = size.height;
      try {
        const task = page.render({
          canvas,
          viewport: page.getViewport({ scale: size.scale }),
          annotationMode: pdfjs.AnnotationMode.DISABLE,
          background: '#ffffff',
        });
        await limited(task.promise, () => task.cancel());
        images.push(
          await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
              (blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))),
              'image/jpeg',
              IMAGE_QUALITY,
            ),
          ),
        );
      } finally {
        // Free the pixels at once instead of waiting for the collector.
        canvas.width = 0;
        canvas.height = 0;
        page.cleanup();
      }
    }
    progress(doc.numPages, doc.numPages);
  } finally {
    await doc.loadingTask.destroy();
  }
  return { images, reduced };
}
