/**
 * «Ver en grande» (ficha, «La mesa»): the page across the width, with arrows to
 * move through the table and the same actions. A native dialog: `Esc` closes it
 * and focus returns to the page.
 */
import { useEffect, useRef, useState } from 'react';
import type { TablePage } from '../domain/table';
import type { TallerPdfLabels } from '../i18n/es';
import { drawPage, limited, WorkerReset } from '../browser/pdfjs';
import type { Source } from '../browser/sources';
import { Icon } from './Icons';
import { fill } from './text';

interface ViewerProps {
  readonly page: TablePage;
  readonly position: number;
  readonly total: number;
  readonly source: Source;
  readonly selected: boolean;
  readonly labels: TallerPdfLabels;
  readonly onMove: (step: -1 | 1) => void;
  readonly onRotate: () => void;
  readonly onRemove: () => void;
  readonly onToggle: () => void;
  readonly onClose: () => void;
}

export function Viewer({
  page,
  position,
  total,
  source,
  selected,
  labels,
  onMove,
  onRotate,
  onRemove,
  onToggle,
  onClose,
}: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [failedAt, setFailedAt] = useState<string | null>(null);
  const shownAt = `${source.id}:${page.sourceIndex}:${page.turn}`;
  const failed = failedAt === shownAt;

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  useEffect(() => {
    if (source.doc) {
      const doc = source.doc;
      let cancelled = false;
      // Another page's time limit may replace the worker meanwhile: then
      // this page is drawn once more on the new one.
      const show = (again: boolean): Promise<void> =>
        doc
          .get()
          .then((pdf) => limited(pdf.getPage(page.sourceIndex + 1)))
          .then((pdfPage) => {
            if (cancelled || !canvas.current) return;
            const box = {
              width: Math.min(960, window.innerWidth - 48),
              height: Math.max(240, window.innerHeight - 200),
            };
            return drawPage(pdfPage, canvas.current, box, page.turn);
          })
          .catch((error: unknown) => {
            if (again && !cancelled && error instanceof WorkerReset)
              return show(false);
            throw error;
          });
      void show(true).catch(() => !cancelled && setFailedAt(shownAt));
      return () => {
        cancelled = true;
      };
    }
  }, [source, page.sourceIndex, page.turn, shownAt]);

  // A photo is shown from its own file; the turn is only a CSS rotation.
  useEffect(() => {
    const node = image.current;
    if (source.doc || !node) return;
    const url = URL.createObjectURL(source.file);
    node.src = url;
    return () => URL.revokeObjectURL(url);
  }, [source]);

  const n = position + 1;
  return (
    <dialog
      ref={dialog}
      className="tp-viewer"
      aria-label={fill(labels.viewer.label, { n, total })}
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') onMove(-1);
        else if (event.key === 'ArrowRight') onMove(1);
      }}
    >
      <div className="tp-viewer-bar">
        <p>
          {fill(labels.viewer.label, { n, total })}
          <span className="tp-tag" data-colour={source.color % 6}>
            {source.name}
          </span>
        </p>
        <button
          type="button"
          className="tp-button tp-quiet tp-icon-button"
          aria-label={labels.viewer.close}
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="tp-viewer-page">
        {source.doc ? (
          failed ? (
            <p className="tp-blank">{labels.table.noPreview}</p>
          ) : (
            <canvas ref={canvas} />
          )
        ) : (
          <img
            ref={image}
            alt=""
            style={{ transform: `rotate(${page.turn}deg)` }}
          />
        )}
      </div>
      <div className="tp-viewer-actions">
        <button
          type="button"
          className="tp-button tp-icon-button"
          aria-label={labels.viewer.previous}
          disabled={n === 1}
          onClick={() => onMove(-1)}
        >
          <Icon name="left" />
        </button>
        <div className="tp-viewer-tools">
          <button type="button" className="tp-button" onClick={onRotate}>
            <Icon name="rotate" />
            {labels.table.rotate}
          </button>
          <label className="tp-button tp-toggle">
            <input type="checkbox" checked={selected} onChange={onToggle} />
            {fill(labels.table.select, { n })}
          </label>
          <button type="button" className="tp-button" onClick={onRemove}>
            <Icon name="trash" />
            {labels.table.remove}
          </button>
        </div>
        <button
          type="button"
          className="tp-button tp-icon-button"
          aria-label={labels.viewer.next}
          disabled={n === total}
          onClick={() => onMove(1)}
        >
          <Icon name="right" />
        </button>
      </div>
    </dialog>
  );
}
