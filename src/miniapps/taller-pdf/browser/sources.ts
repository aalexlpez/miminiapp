/**
 * Opening what the person chooses (ficha, «Entradas y límites»). The chosen
 * `File` stays the only copy of the bytes on this page: pdf.js gets a buffer it
 * may keep, and the writer reads the file itself.
 */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { detectKind } from '../domain/kinds';
import {
  fitPixels,
  jpgOrientation,
  pngHasAlpha,
  stripJpg,
  webpHasAlpha,
} from '../domain/photo';
import { limited, openPdf, OpenError, ViewerDoc, WorkerReset } from './pdfjs';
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
  readonly doc?: ViewerDoc;
  /** Index into the source palette (ficha: violet, lime, coral…). */
  readonly color: number;
  /** A photo above 16 MP, drawn smaller (ficha, «Fotos»). */
  readonly reduced?: boolean;
}

async function pdfSizes(doc: PDFDocumentProxy): Promise<PageSize[]> {
  const sizes: PageSize[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await limited(doc.getPage(n));
    const view = page.getViewport({ scale: 1 });
    sizes.push({ width: view.width, height: view.height });
  }
  return sizes;
}

async function decode(file: Blob): Promise<ImageBitmap> {
  // The camera's orientation is applied here (ficha, «Fotos»).
  return createImageBitmap(file, { imageOrientation: 'from-image' });
}

/**
 * The photo drawn once, within 16 MP: JPG 0.92 on white, or PNG when it has
 * transparency (ficha, «Fidelidad»). A canvas writes no Exif, XMP or IPTC.
 */
async function encode(bitmap: ImageBitmap, png: boolean): Promise<Blob> {
  const size = fitPixels(bitmap.width, bitmap.height);
  const canvas = new OffscreenCanvas(size.width, size.height);
  const context = canvas.getContext('2d');
  if (!context) throw new SourceError('damaged');
  if (!png) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, size.width, size.height);
  }
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, size.width, size.height);
  return canvas.convertToBlob(
    png ? { type: 'image/png' } : { type: 'image/jpeg', quality: 0.92 },
  );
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
    const read = async () => new Uint8Array(await file.arrayBuffer());
    let opened: { doc: PDFDocumentProxy; sizes: PageSize[] };
    try {
      opened = await openWithSizes(read);
    } catch (error) {
      // A file that cannot be read in time is explained as unreadable.
      throw new SourceError(
        error instanceof OpenError && error.problem === 'protected'
          ? 'protected'
          : 'damaged',
      );
    }
    const { doc, sizes } = opened;
    return { ...base, kind, file, doc: new ViewerDoc(doc, read), sizes };
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await decode(file);
  } catch {
    throw new SourceError(kind === 'heic' ? 'heic' : 'damaged');
  }
  try {
    const fit = fitPixels(bitmap.width, bitmap.height);
    const sizes = [{ width: fit.width, height: fit.height }];
    const photo = { ...base, sizes, reduced: fit.reduced };
    const bytes =
      kind === 'jpg' || kind === 'png' || kind === 'webp'
        ? new Uint8Array(await file.arrayBuffer())
        : null;
    // A JPG already upright and within 16 MP keeps its compressed picture
    // byte for byte; only its Exif, XMP and IPTC blocks are cut out.
    if (kind === 'jpg' && !fit.reduced && jpgOrientation(bytes!) === 1) {
      const stripped = stripJpg(bytes!);
      if (stripped) {
        return {
          ...photo,
          kind: 'jpg',
          file: new Blob([stripped as Uint8Array<ArrayBuffer>], {
            type: 'image/jpeg',
          }),
        };
      }
    }
    const png =
      (kind === 'png' && pngHasAlpha(bytes!)) ||
      (kind === 'webp' && webpHasAlpha(bytes!));
    // A PNG with transparency within 16 MP goes in as it is; pdf-lib keeps
    // only its pixels, none of its text chunks.
    if (png && kind === 'png' && !fit.reduced) {
      return { ...photo, kind: 'png', file };
    }
    return {
      ...photo,
      kind: png ? 'png' : 'jpg',
      file: await encode(bitmap, png),
    };
  } finally {
    bitmap.close();
  }
}

/**
 * Opens a PDF and reads its page sizes. If another file's time limit replaced
 * the worker meanwhile, this file is not to blame: it tries once more.
 */
async function openWithSizes(
  read: () => Promise<Uint8Array>,
  again = true,
): Promise<{ doc: PDFDocumentProxy; sizes: PageSize[] }> {
  let doc: PDFDocumentProxy | undefined;
  try {
    doc = await openPdf(await read());
    return { doc, sizes: await pdfSizes(doc) };
  } catch (error) {
    void doc?.loadingTask.destroy();
    if (again && error instanceof WorkerReset)
      return openWithSizes(read, false);
    throw error;
  }
}

/** Frees what pdf.js holds for a source; the file itself goes with the page. */
export function releaseSource(source: Source): void {
  source.doc?.release();
}
