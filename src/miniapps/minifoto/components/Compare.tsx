/**
 * Before and after, side by side, with one zoom for both, so the face can
 * be checked (experiencia §6, step 3). The «before» shows the same framing.
 */
import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { Rect } from '../domain/geometry';
import type { Size } from '../domain/requirement';

export interface CompareProps {
  readonly originalUrl: string;
  readonly source: Size;
  readonly crop: Rect;
  readonly resultUrl: string;
  readonly result: Size;
  readonly labels: {
    readonly compareLabel: string;
    readonly before: string;
    readonly after: string;
    readonly zoom: string;
  };
  readonly beforeCaption: string;
  readonly afterCaption: string;
}

const zooms = [1, 2, 4] as const;

export function Compare({
  originalUrl,
  source,
  crop,
  resultUrl,
  result,
  labels,
  beforeCaption,
  afterCaption,
}: CompareProps) {
  const [zoom, setZoom] = useState<(typeof zooms)[number]>(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    pan: typeof pan;
    w: number;
    h: number;
  }>(undefined);
  const limit = (1 - 1 / zoom) / 2;
  const clamp = (value: number) => Math.max(-limit, Math.min(limit, value));
  const transform =
    zoom === 1
      ? undefined
      : `scale(${zoom}) translate(${pan.x * 100}%, ${pan.y * 100}%)`;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (zoom === 1 || event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      pan,
      w: bounds.width,
      h: bounds.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    setPan({
      x: clamp(start.pan.x + (event.clientX - start.x) / start.w / zoom),
      y: clamp(start.pan.y + (event.clientY - start.y) / start.h / zoom),
    });
  };
  const onPointerEnd = () => {
    drag.current = undefined;
  };
  const pane = (children: ReactNode, caption: string, name: string) => (
    <figure className="mf-pane">
      <div
        className="mf-pane-view"
        style={{ aspectRatio: `${result.width} / ${result.height}` }}
        data-zoomed={zoom > 1 ? '' : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        <div className="mf-pane-content" style={{ transform }}>
          {children}
        </div>
      </div>
      <figcaption>
        <span>{name}</span> {caption}
      </figcaption>
    </figure>
  );

  return (
    <section className="mf-compare" aria-label={labels.compareLabel}>
      <div className="mf-panes">
        {pane(
          <img
            src={originalUrl}
            alt=""
            draggable={false}
            style={{
              width: `${(source.width / crop.width) * 100}%`,
              height: `${(source.height / crop.height) * 100}%`,
              left: `${(-crop.x / crop.width) * 100}%`,
              top: `${(-crop.y / crop.height) * 100}%`,
            }}
          />,
          beforeCaption,
          labels.before,
        )}
        {pane(
          <img src={resultUrl} alt="" draggable={false} />,
          afterCaption,
          labels.after,
        )}
      </div>
      <div className="mf-zoom" role="group" aria-label={labels.zoom}>
        {zooms.map((value) => (
          <button
            key={value}
            type="button"
            className="mf-chip"
            aria-pressed={zoom === value}
            onClick={() => {
              setZoom(value);
              setPan({ x: 0, y: 0 });
            }}
          >
            {value}×
          </button>
        ))}
      </div>
    </section>
  );
}
