/**
 * Viewer side (ADR-MMA-031, A1): pdf.js opens, counts and draws pages. It is
 * loaded only by this miniapp, right after the page becomes interactive.
 */
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import { BundledDataFactory } from './resources';

type PdfJs = typeof import('pdfjs-dist');

let library: Promise<PdfJs> | null = null;
let sharedWorker: InstanceType<PdfJs['PDFWorker']> | null = null;

export function loadPdfJs(): Promise<PdfJs> {
  library ??= Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    // Start the worker now, so it is downloaded before the first file and
    // the table opens files offline once the page has loaded (A6).
    sharedWorker ??= new pdfjs.PDFWorker();
    return pdfjs;
  });
  return library;
}

export type OpenProblem = 'protected' | 'damaged';

export class OpenError extends Error {
  constructor(readonly problem: OpenProblem) {
    super(problem);
  }
}

/** Safe settings: canvas only, no scripts, no XFA, no system fonts. */
export async function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({
    // pdf.js may take this buffer over; the caller keeps the `File`.
    data: bytes,
    // One worker for every document, instead of one per file.
    worker: (sharedWorker ??= new pdfjs.PDFWorker()),
    enableXfa: false,
    useSystemFonts: false,
    useWorkerFetch: false,
    BinaryDataFactory: BundledDataFactory,
    stopAtErrors: false,
    verbosity: 0,
  });
  let doc: PDFDocumentProxy;
  try {
    doc = await task.promise;
  } catch (error) {
    throw new OpenError(
      error instanceof pdfjs.PasswordException ? 'protected' : 'damaged',
    );
  }
  // Any encryption, even without an opening password, is refused (D-T6).
  if ((await doc.getPermissions()) !== null) {
    await task.destroy();
    throw new OpenError('protected');
  }
  return doc;
}

/** Draws a page into a canvas `width` CSS pixels wide, with the table's turn. */
export async function drawPage(
  page: PDFPageProxy,
  canvas: HTMLCanvasElement,
  box: { readonly width: number; readonly height: number },
  turn: number,
): Promise<void> {
  const pdfjs = await loadPdfJs();
  const rotation = (page.rotate + turn) % 360;
  const base = page.getViewport({ scale: 1, rotation });
  // The whole page fits in the box, turned as it is on the table.
  const fit = Math.min(box.width / base.width, box.height / base.height);
  const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
  const viewport = page.getViewport({ scale: fit * ratio, rotation });
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  canvas.style.width = `${Math.round(base.width * fit)}px`;
  await page.render({
    canvas,
    viewport,
    annotationMode: pdfjs.AnnotationMode.DISABLE,
    background: '#ffffff',
  }).promise;
}
