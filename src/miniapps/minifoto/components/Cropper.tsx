/**
 * The framing box over the photo (ficha, «Encuadre»): it follows the finger
 * or the mouse, grows or shrinks from a dot on any corner, zooms with a
 * pinch, the wheel or the buttons, never leaves the photo, and works with
 * the keyboard.
 */
import {
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  centredView,
  clampView,
  cropRect,
  maxZoom,
  minZoom,
  resizeView,
  zoomView,
  type Corner,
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
const corners: readonly Corner[] = ['nw', 'ne', 'sw', 'se'];

interface Point {
  readonly x: number;
  readonly y: number;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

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
  const frame = useRef<HTMLDivElement>(null);
  // Fingers on the photo; one on the frame drags it, two anywhere pinch.
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<
    | {
        kind: 'drag';
        id: number;
        from: Point;
        view: CropView;
        width: number;
        height: number;
      }
    | { kind: 'pinch'; distance: number; view: CropView }
    | {
        kind: 'resize';
        id: number;
        corner: Corner;
        view: CropView;
        bounds: DOMRect;
      }
  >(undefined);
  const latest = useRef({ view, source, target, onChange });
  useEffect(() => {
    latest.current = { view, source, target, onChange };
  });
  const rect = cropRect(source, target, view);
  const pct = (value: number, total: number) => `${(value / total) * 100}%`;
  const centre = (value: number, total: number) =>
    Number((value / total).toFixed(5));
  const place = {
    '--mf-fx': centre(rect.x + rect.width / 2, source.width),
    '--mf-fy': centre(rect.y + rect.height / 2, source.height),
    width: pct(rect.width, source.width),
    height: pct(rect.height, source.height),
  } as CSSProperties;

  // A frame that grows while it eases towards its new place would cross the
  // photo's edge on the way (Centrar, Alejar, the wheel): it jumps instead.
  // Turning the easing off, applying the change and turning it back on
  // within the same frame leaves nothing to ease.
  const shown = useRef<{ width: number; height: number }>(undefined);
  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = { width: rect.width, height: rect.height };
    const element = box.current;
    if (
      !before ||
      !element ||
      (rect.width <= before.width && rect.height <= before.height)
    )
      return;
    element.dataset.instant = '';
    frame.current?.getBoundingClientRect();
    delete element.dataset.instant;
  }, [rect.width, rect.height]);

  // On the box, so the frame and its shade stop easing together.
  const setDragging = (on: boolean) => {
    if (!box.current) return;
    if (on) box.current.dataset.dragging = '';
    else delete box.current.dataset.dragging;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !box.current) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, point);
    event.currentTarget.setPointerCapture(event.pointerId);
    const [first, second] = [...pointers.current.values()];
    if (first && second) {
      gesture.current = {
        kind: 'pinch',
        distance: Math.max(1, distance(first, second)),
        view,
      };
      setDragging(true);
      return;
    }
    const hit = event.target as Element;
    const bounds = box.current.getBoundingClientRect();
    const handle = hit.closest<HTMLElement>('[data-corner]');
    if (handle) {
      gesture.current = {
        kind: 'resize',
        id: event.pointerId,
        corner: handle.dataset.corner as Corner,
        view,
        bounds,
      };
      setDragging(true);
      return;
    }
    if (!hit.closest('.mf-frame')) return;
    gesture.current = {
      kind: 'drag',
      id: event.pointerId,
      from: point,
      view,
      width: bounds.width,
      height: bounds.height,
    };
    setDragging(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    const now = gesture.current;
    if (now?.kind === 'drag' && now.id === event.pointerId) {
      onChange(
        clampView(source, target, {
          ...now.view,
          cx: now.view.cx + (event.clientX - now.from.x) / now.width,
          cy: now.view.cy + (event.clientY - now.from.y) / now.height,
        }),
      );
    } else if (now?.kind === 'resize' && now.id === event.pointerId) {
      onChange(
        resizeView(source, target, now.view, now.corner, {
          x: (event.clientX - now.bounds.left) / now.bounds.width,
          y: (event.clientY - now.bounds.top) / now.bounds.height,
        }),
      );
    } else if (now?.kind === 'pinch') {
      const [first, second] = [...pointers.current.values()];
      if (!first || !second) return;
      // Fingers apart: a smaller frame, closer to the photo.
      onChange(
        zoomView(
          source,
          target,
          now.view,
          (now.view.zoom * distance(first, second)) / now.distance,
        ),
      );
    }
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    gesture.current = undefined;
    setDragging(false);
  };

  // The wheel over the photo zooms the frame. At either limit it has
  // nothing to do, so the page scrolls instead. Zooming cannot be passive.
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY === 0) return;
      const { view, source, target, onChange } = latest.current;
      const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
      const next = zoomView(
        source,
        target,
        view,
        view.zoom * Math.exp((-event.deltaY * lines) / 500),
      );
      if (next.zoom === view.zoom) return;
      event.preventDefault();
      onChange(next);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, []);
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
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDragStart={(event) => event.preventDefault()}
      >
        {/* The photo and the shade around the frame are clipped to the
            rounded box; the frame and its corner dots sit above, so a dot
            on a corner that touches the photo's edge is never cut. */}
        <div className="mf-crop-clip">
          <img src={url} alt={alt} draggable={false} />
          <span className="mf-shade" style={place} aria-hidden="true" />
        </div>
        <div
          ref={frame}
          className="mf-frame"
          role="group"
          tabIndex={0}
          aria-label={labels.frameLabel}
          aria-describedby="mf-frame-help"
          style={place}
          onKeyDown={onKeyDown}
        >
          <span className="mf-frame-grid" aria-hidden="true" />
          {corners.map((corner) => (
            <span
              key={corner}
              className="mf-handle"
              data-corner={corner}
              aria-hidden="true"
            />
          ))}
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
          aria-disabled={view.zoom <= minZoom}
          onClick={() => {
            if (view.zoom > minZoom)
              onChange(zoomView(source, target, view, view.zoom / zoomStep));
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9" />
          </svg>
        </button>
        <button
          type="button"
          className="mf-button mf-icon-button"
          aria-label={labels.zoomIn}
          aria-disabled={view.zoom >= maxZoom}
          onClick={() => {
            if (view.zoom < maxZoom)
              onChange(zoomView(source, target, view, view.zoom * zoomStep));
          }}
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
