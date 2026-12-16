/**
 * Taller PDF · TP-01/I1 technical prototype. Enough table to measure the
 * approved libraries (ADR-MMA-031) on real builds: open, draw, turn, move,
 * remove and download. The final table and its design come in I2.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { defaultSheet } from './domain/sheet';
import {
  movePage,
  removePages,
  rotatePages,
  type TablePage,
} from './domain/table';
import { drawPage, loadPdfJs, openPdf, OpenError } from './browser/pdfjs';
import type { SourceKind, WriterSource } from './browser/protocol';
import { writeExample, writePdf, WriterError } from './browser/writer';
import type { TallerPdfLabels } from './i18n/es';

interface Source extends WriterSource {
  readonly name: string;
  readonly doc?: PDFDocumentProxy;
  readonly preview?: string;
}

interface Metrics {
  start: number;
  drawn: number[];
  opened?: number;
  written?: number;
  writeMs?: number;
  bytes?: number;
}

declare global {
  interface Window {
    __taller?: Metrics;
  }
}

function kindOf(file: File): SourceKind | null {
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))
    return 'pdf';
  if (file.type === 'image/jpeg') return 'jpg';
  if (file.type === 'image/png') return 'png';
  return null;
}

let sequence = 0;
const nextId = (prefix: string) => `${prefix}${++sequence}`;

function Thumb({
  page,
  source,
  onDrawn,
}: {
  page: TablePage;
  source: Source;
  onDrawn: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setVisible(true),
      { rootMargin: '200px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || !source.doc || !canvas.current) return;
    let cancelled = false;
    const node = canvas.current;
    void source.doc.getPage(page.sourceIndex + 1).then(async (pdfPage) => {
      if (cancelled) return;
      await drawPage(pdfPage, node, 160, page.turn);
      if (!cancelled) onDrawn();
    });
    return () => {
      cancelled = true;
    };
  }, [visible, source.doc, page.sourceIndex, page.turn, onDrawn]);
  if (source.preview) {
    return (
      <img
        src={source.preview}
        alt=""
        width={160}
        style={{ transform: `rotate(${page.turn}deg)` }}
        onLoad={onDrawn}
      />
    );
  }
  return (
    <canvas ref={canvas} width={160} height={207} className="taller-thumb" />
  );
}

export default function App({ labels }: { labels: TallerPdfLabels }) {
  const [sources, setSources] = useState<Source[]>([]);
  const [pages, setPages] = useState<TablePage[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Start downloading the viewer right away, without blocking the page (A6).
  useEffect(() => {
    void loadPdfJs();
  }, []);

  const addFiles = useCallback(
    async (
      files: readonly { name: string; bytes: Uint8Array; kind: SourceKind }[],
    ) => {
      window.__taller = { start: performance.now(), drawn: [] };
      setMessage('');
      for (const file of files) {
        const id = nextId('s');
        try {
          if (file.kind === 'pdf') {
            const doc = await openPdf(file.bytes);
            const source: Source = {
              id,
              kind: 'pdf',
              bytes: file.bytes,
              name: file.name,
              doc,
            };
            setSources((list) => [...list, source]);
            setPages((list) => [
              ...list,
              ...Array.from({ length: doc.numPages }, (_, index) => ({
                id: nextId('p'),
                sourceId: id,
                sourceIndex: index,
                turn: 0 as const,
              })),
            ]);
          } else {
            const blob = new Blob([file.bytes.slice()], {
              type: file.kind === 'jpg' ? 'image/jpeg' : 'image/png',
            });
            const bitmap = await createImageBitmap(blob);
            const source: Source = {
              id,
              kind: file.kind,
              bytes: file.bytes,
              name: file.name,
              width: bitmap.width,
              height: bitmap.height,
              preview: URL.createObjectURL(blob),
            };
            bitmap.close();
            setSources((list) => [...list, source]);
            setPages((list) => [
              ...list,
              { id: nextId('p'), sourceId: id, sourceIndex: 0, turn: 0 },
            ]);
          }
        } catch (error) {
          setMessage(
            error instanceof OpenError && error.problem === 'protected'
              ? labels.protected
              : labels.damaged,
          );
        }
      }
      if (window.__taller)
        window.__taller.opened = performance.now() - window.__taller.start;
    },
    [labels],
  );

  const onDrawn = useCallback(() => {
    const metrics = window.__taller;
    if (metrics) metrics.drawn.push(performance.now() - metrics.start);
  }, []);

  async function onChoose(list: FileList | null) {
    if (!list) return;
    const accepted = [];
    for (const file of Array.from(list)) {
      const kind = kindOf(file);
      if (!kind) {
        setMessage(labels.unsupported);
        continue;
      }
      accepted.push({
        name: file.name,
        kind,
        bytes: new Uint8Array(await file.arrayBuffer()),
      });
    }
    await addFiles(accepted);
  }

  async function onExample() {
    setBusy(true);
    try {
      const [contract, proof] = await writeExample();
      await addFiles([
        { name: 'contrato-de-renta.pdf', kind: 'pdf', bytes: contract! },
        { name: 'comprobante-de-domicilio.pdf', kind: 'pdf', bytes: proof! },
      ]);
    } finally {
      setBusy(false);
    }
  }

  async function onDownload() {
    setBusy(true);
    const started = performance.now();
    try {
      const bytes = await writePdf(sources, pages, defaultSheet);
      const url = URL.createObjectURL(
        new Blob([bytes.slice()], { type: 'application/pdf' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = 'unido.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      if (window.__taller) {
        window.__taller.writeMs = performance.now() - started;
        window.__taller.bytes = bytes.byteLength;
      }
    } catch (error) {
      setMessage(
        error instanceof WriterError && error.problem === 'protected'
          ? labels.protected
          : labels.failed,
      );
    } finally {
      setBusy(false);
    }
  }

  const byId = new Map(sources.map((source) => [source.id, source]));
  return (
    <section className="taller" aria-labelledby="taller-heading">
      <h2 id="taller-heading">{labels.heading}</h2>
      <p>
        <label>
          {labels.choose}{' '}
          <input
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png"
            data-testid="taller-input"
            onChange={(event) => void onChoose(event.currentTarget.files)}
          />
        </label>{' '}
        <button type="button" onClick={() => void onExample()} disabled={busy}>
          {labels.example}
        </button>{' '}
        <button
          type="button"
          onClick={() => void onDownload()}
          disabled={busy || pages.length === 0}
        >
          {labels.download} · {pages.length} {labels.pages}
        </button>
      </p>
      <p role="status">{message}</p>
      <ol className="taller-grid">
        {pages.map((page, index) => {
          const source = byId.get(page.sourceId);
          if (!source) return null;
          const only = new Set([page.id]);
          return (
            <li key={page.id} data-turn={page.turn}>
              <Thumb page={page} source={source} onDrawn={onDrawn} />
              <span>{index + 1}</span>
              <button
                type="button"
                onClick={() => setPages((list) => rotatePages(list, only))}
              >
                {labels.rotate}
              </button>
              <button
                type="button"
                onClick={() => setPages((list) => removePages(list, only))}
              >
                {labels.remove}
              </button>
              <button
                type="button"
                onClick={() =>
                  setPages((list) => movePage(list, page.id, index - 1))
                }
              >
                {labels.earlier}
              </button>
              <button
                type="button"
                onClick={() =>
                  setPages((list) => movePage(list, page.id, index + 1))
                }
              >
                {labels.later}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
