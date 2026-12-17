/**
 * Main-thread client of the writer worker (ADR-MMA-031, A5). Every job has a
 * time limit: past it the worker is terminated and replaced.
 */
import type { SheetOptions } from '../domain/sheet';
import type { TablePage } from '../domain/table';
import type { WriterRequest, WriterResponse, WriterSource } from './protocol';

export type WriterProblem = 'protected' | 'damaged' | 'timeout' | 'unknown';

export class WriterError extends Error {
  constructor(readonly problem: WriterProblem) {
    super(problem);
  }
}

export const WRITER_TIME_LIMIT_MS = 60_000;

let worker: Worker | null = null;
let nextJob = 1;

function start(): Worker {
  worker ??= new Worker(new URL('./writer.worker.ts', import.meta.url), {
    type: 'module',
  });
  return worker;
}

/**
 * Starts the worker, and so downloads pdf-lib, before it is needed (A6): the
 * table keeps working when the connection drops after the page loaded.
 */
export function warmWriter(): void {
  start();
}

type Job<T> = T extends unknown ? Omit<T, 'job'> : never;

function run(
  request: Job<WriterRequest>,
  limit = WRITER_TIME_LIMIT_MS,
): Promise<Uint8Array[]> {
  const job = nextJob++;
  const current = start();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      current.removeEventListener('message', onMessage);
      current.terminate();
      if (worker === current) worker = null;
      reject(new WriterError('timeout'));
    }, limit);
    function onMessage(event: MessageEvent<WriterResponse>) {
      if (event.data.job !== job) return;
      clearTimeout(timer);
      current.removeEventListener('message', onMessage);
      if (event.data.ok) resolve(event.data.files);
      else reject(new WriterError(event.data.problem));
    }
    current.addEventListener('message', onMessage);
    current.postMessage({ ...request, job } as WriterRequest);
  });
}

export async function writePdf(
  sources: readonly WriterSource[],
  pages: readonly TablePage[],
  sheet: SheetOptions,
): Promise<Uint8Array> {
  // Only plain data crosses to the worker: never the viewer's objects. A
  // `File` is passed by reference, so its bytes are not copied here.
  const plain = sources.map(({ id, kind, file }) => ({ id, kind, file }));
  const [file] = await run({ type: 'build', sources: plain, pages, sheet });
  return file!;
}

/** One PDF per group, for «Separar». */
export function writePdfs(
  sources: readonly WriterSource[],
  groups: readonly (readonly TablePage[])[],
  sheet: SheetOptions,
): Promise<Uint8Array[]> {
  const plain = sources.map(({ id, kind, file }) => ({ id, kind, file }));
  return run({ type: 'split', sources: plain, groups, sheet });
}

export function writeExample(): Promise<Uint8Array[]> {
  return run({ type: 'example' });
}
