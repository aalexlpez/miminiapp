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

export type OpenProblem = 'protected' | 'damaged' | 'timeout';

export class OpenError extends Error {
  constructor(readonly problem: OpenProblem) {
    super(problem);
  }
}

/**
 * Every pdf.js step has a time limit (A5, TP-09): past it the worker is
 * terminated and a new one starts; documents open again from their own files
 * the next time they are needed (`ViewerDoc`).
 */
export const VIEWER_TIME_LIMIT_MS = 20_000;

let generation = 0;

/** Changes each time the worker is replaced. */
export function viewerGeneration(): number {
  return generation;
}

/**
 * The step was waiting on a worker that another step's time limit replaced:
 * it is not to blame and can be tried again on the new worker.
 */
export class WorkerReset extends Error {}

/** Steps under way on the current worker, to release when it is replaced. */
const running = new Set<(error: unknown) => void>();

function resetWorker(): void {
  sharedWorker?.destroy();
  sharedWorker = null;
  generation++;
  for (const stop of [...running]) stop(new WorkerReset());
}

/**
 * `work`, or an `OpenError('timeout')` once the limit passes; the time spent
 * while `holding()` (a drag pausing the thumbnails) does not count.
 */
export function limited<T>(
  work: Promise<T>,
  cancel?: () => void,
  holding: () => boolean = () => false,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const stop = (error: unknown) => {
      clearTimeout(timer);
      running.delete(stop);
      reject(error);
    };
    const arm = () => {
      timer = setTimeout(() => {
        if (holding()) return arm();
        running.delete(stop);
        cancel?.();
        reject(new OpenError('timeout'));
        resetWorker();
      }, VIEWER_TIME_LIMIT_MS);
    };
    running.add(stop);
    arm();
    work.then((value) => {
      clearTimeout(timer);
      running.delete(stop);
      resolve(value);
    }, stop);
  });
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
    doc = await limited(task.promise, () => void task.destroy());
  } catch (error) {
    if (error instanceof OpenError || error instanceof WorkerReset) throw error;
    throw new OpenError(
      error instanceof pdfjs.PasswordException ? 'protected' : 'damaged',
    );
  }
  // Any encryption, even without an opening password, is refused (D-T6).
  if ((await limited(doc.getPermissions())) !== null) {
    await task.destroy();
    throw new OpenError('protected');
  }
  return doc;
}

/**
 * A source's document on the current worker. After a reset (`limited`) it
 * opens again from the source's file, so one bad page cannot leave the rest
 * of the table without previews.
 */
export class ViewerDoc {
  private current: Promise<PDFDocumentProxy> | null;
  private made = generation;

  constructor(
    first: PDFDocumentProxy,
    private readonly read: () => Promise<Uint8Array>,
  ) {
    this.current = Promise.resolve(first);
  }

  get(): Promise<PDFDocumentProxy> {
    if (!this.current || this.made !== generation) {
      this.release();
      this.made = generation;
      this.current = this.read().then(openPdf);
    }
    return this.current;
  }

  release(): void {
    void this.current?.then(
      (doc) => doc.loadingTask.destroy(),
      () => undefined,
    );
    this.current = null;
  }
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
  const task = page.render({
    canvas,
    viewport,
    annotationMode: pdfjs.AnnotationMode.DISABLE,
    background: '#ffffff',
  });
  await limited(task.promise, () => task.cancel());
}
