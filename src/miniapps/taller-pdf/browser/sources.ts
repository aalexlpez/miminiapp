/**
 * Opening what the person chooses (ficha, «Entradas y límites»). The chosen
 * `File` stays the only copy of the bytes on this page: pdf.js gets a buffer it
 * may keep, and the writer reads the file itself.
 */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { detectKind } from '../domain/kinds';
import { openPdf, OpenError } from './pdfjs';
import type { WriterKind } from './protocol';

export type SourceProblem = 'protected' | 'damaged' | 'unsupported' | 'heic';

export class SourceError extends Error {
  constructor(readonly problem: SourceProblem) {
    super(problem);
  }
}

/** Page size in PDF points, as shown (with the source's own rotation). */
export interface PageSize {
  readonly width: number;
  readonly height: number;
}

export interface Source {
  readonly id: string;
  readonly name: string;
  readonly kind: WriterKind;
  /** What the writer reads: the chosen file, or the photo re-encoded once. */
  readonly file: Blob;
  readonly bytes: number;
  readonly sizes: readonly PageSize[];
  readonly doc?: PDFDocumentProxy;
  /** Index into the source palette (ficha: violet, lime, coral…). */
  readonly color: number;
}

async function pdfSizes(doc: PDFDocumentProxy): Promise<PageSize[]> {
  const sizes: PageSize[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const view = page.getViewport({ scale: 1 });
    sizes.push({ width: view.width, height: view.height });
  }
  return sizes;
}

async function decode(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: 'from-image' });
}

/** WebP and HEIC are re-encoded once to JPG 0.92 (ficha, «Fidelidad»). */
async function toJpeg(bitmap: ImageBitmap): Promise<Blob> {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext('2d');
  if (!context) throw new SourceError('damaged');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, bitmap.width, bitmap.height);
  context.drawImage(bitmap, 0, 0);
  return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
}

export async function openSource(
  file: File,
  id: string,
  color: number,
): Promise<Source> {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  const kind = detectKind(head, file.type, file.name);
  const base = { id, name: file.name, bytes: file.size, color };
  if (kind === 'other') throw new SourceError('unsupported');
  if (kind === 'pdf') {
    let doc: PDFDocumentProxy;
    try {
      doc = await openPdf(new Uint8Array(await file.arrayBuffer()));
    } catch (error) {
      throw new SourceError(
        error instanceof OpenError ? error.problem : 'damaged',
      );
    }
    return { ...base, kind, file, doc, sizes: await pdfSizes(doc) };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await decode(file);
  } catch {
    throw new SourceError(kind === 'heic' ? 'heic' : 'damaged');
  }
  try {
    const sizes = [{ width: bitmap.width, height: bitmap.height }];
    if (kind === 'jpg' || kind === 'png') return { ...base, kind, file, sizes };
    return { ...base, kind: 'jpg', file: await toJpeg(bitmap), sizes };
  } finally {
    bitmap.close();
  }
}

/** Frees what pdf.js holds for a source; the file itself goes with the page. */
export function releaseSource(source: Source): void {
  void source.doc?.loadingTask.destroy();
}
