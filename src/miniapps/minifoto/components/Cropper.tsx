/**
 * The framing box over the photo (ficha, «Encuadre»): it follows the finger
 * or the mouse, never leaves the photo, and works with the keyboard.
 */
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import {
  centredView,
  clampView,
  cropRect,
  maxZoom,
  minZoom,
  zoomView,
  type CropView,
} from '../domain/geometry';
import type { Size } from '../domain/requirement';

export interface CropperProps {
  readonly url: string;
  readonly source: Size;
  readonly target: Size;
  readonly view: CropView;
  readonly onChange: (view: CropView) => void;
  readonly labels: {
    readonly frameLabel: string;
    readonly frameHelp: string;
    readonly zoomIn: string;
    readonly zoomOut: string;
    readonly centre: string;
  };
  readonly alt: string;
}

const zoomStep = 1.25;

export function Cropper({
  url,
  source,
  target,
  view,
  onChange,
  labels,
  alt,
}: CropperProps) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    view: CropView;
    width: number;
    height: number;
  }>(undefined);
  const rect = cropRect(source, target, view);
  const pct = (value: number, total: number) => `${(value / total) * 100}%`;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !box.current) return;
    const bounds = box.current.getBoundingClientRect();
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      view,
      width: bounds.width,
      height: bounds.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = '';
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    onChange(
      clampView(source, target, {
        ...start.view,
        cx: start.view.cx + (event.clientX - start.x) / start.width,
        cy: start.view.cy + (event.clientY - start.y) / start.height,
      }),
    );
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = undefined;
    delete event.currentTarget.dataset.dragging;
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      onChange(
        clampView(source, target, {
          ...view,
          cx: view.cx + move[0],
          cy: view.cy + move[1],
        }),
      );
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      onChange(zoomView(source, target, view, view.zoom * zoomStep));
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      onChange(zoomView(source, target, view, view.zoom / zoomStep));
    }
  };

  return (
    <div className="mf-cropper">
      <div
        className="mf-crop"
        ref={box}
        style={{
          aspectRatio: `${source.width} / ${source.height}`,
          width: `min(100%, calc(var(--mf-max-h) * ${source.width / source.height}))`,
        }}
      >
        <img src={url} alt={alt} draggable={false} />
        <div
          className="mf-frame"
          role="group"
          tabIndex={0}
          aria-label={labels.frameLabel}
          aria-describedby="mf-frame-help"
          style={{
            left: pct(rect.x, source.width),
            top: pct(rect.y, source.height),
            width: pct(rect.width, source.width),
            height: pct(rect.height, source.height),
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onKeyDown={onKeyDown}
        >
          <span className="mf-frame-grid" aria-hidden="true" />
        </div>
      </div>
      <p id="mf-frame-help" className="mf-note">
        {labels.frameHelp}
      </p>
      <div className="mf-row mf-crop-tools">
        <button
          type="button"
          className="mf-button mf-icon-button"
          aria-label={labels.zoomOut}
          disabled={view.zoom <= minZoom}
          onClick={() =>
            onChange(zoomView(source, target, view, view.zoom / zoomStep))
          }
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9" />
          </svg>
        </button>
        <button
          type="button"
          className="mf-button mf-icon-button"
          aria-label={labels.zoomIn}
          disabled={view.zoom >= maxZoom}
          onClick={() =>
            onChange(zoomView(source, target, view, view.zoom * zoomStep))
          }
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9M8 3.5v9" />
          </svg>
        </button>
        <button
          type="button"
          className="mf-button mf-quiet"
          onClick={() => onChange(clampView(source, target, centredView))}
        >
          {labels.centre}
        </button>
      </div>
    </div>
  );
}
